import hashlib
import json
import math
from collections.abc import Mapping
from datetime import date, datetime, time, timedelta, timezone as datetime_timezone
from decimal import Decimal
from io import BytesIO
from zoneinfo import ZoneInfo

from PIL import Image, UnidentifiedImageError

from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from account.authentication import CookieJWTAuthentication, DiracPulseJWTAuthentication

from account.employee_models import AttendanceCheckoutCorrection, AttendancePunch, EmployeeProfile, LeaveRequest, OfficeLocation
from account.pagination import DefaultPageNumberPagination


IST = ZoneInfo('Asia/Kolkata')
REPORTING_TIME_IST = time(9, 40)
PUNCHES = AttendancePunch.objects.defer('selfie').select_related('checkout_correction')
WORK_MODES = ('on_site', 'wfh', 'client_site')
MAX_SELFIE_BYTES = 2 * 1024 * 1024


def _diracpulse(request):
    return bool(request.auth and request.auth.get('diracpulse'))


def _attendance_day(instant=None):
    return timezone.localdate(instant, timezone=IST)


def _checkout_deadline(day, cutoff):
    # The configured second is inclusive; the next instant starts the closed period.
    return datetime.combine(day, cutoff, tzinfo=IST) + timedelta(seconds=1)


def _punch_deadline(punch):
    return punch.checkout_deadline or _checkout_deadline(punch.date, time(23, 59, 59))


def _office():
    office = OfficeLocation.objects.order_by('-updated_at', '-pk').first()
    if (office and -90 <= office.latitude <= 90 and -180 <= office.longitude <= 180
            and office.radius_meters > 0):
        return office
    return None


def _office_distance(coords, office):
    lat, lng, _ = coords
    lat1, lat2 = map(math.radians, (lat, office.latitude))
    delta_lng = math.radians(lng - office.longitude)
    a = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(delta_lng / 2) ** 2
    return 6_371_000 * 2 * math.asin(math.sqrt(min(1, a)))


def _selfie_bytes(upload):
    if upload is None or not 0 < upload.size <= MAX_SELFIE_BYTES:
        raise ValueError('A JPEG selfie of at most 2 MB is required.')
    try:
        with Image.open(upload, formats=['JPEG']) as image:
            if min(image.size) < 1 or max(image.size) > 2048:
                raise ValueError('The selfie dimensions must be at most 2048 pixels.')
            image.load()
            output = BytesIO()
            image.convert('RGB').save(output, 'JPEG', quality=85)
            if output.tell() > MAX_SELFIE_BYTES:
                raise ValueError('The processed selfie exceeds 2 MB.')
            return output.getvalue()
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError) as exc:
        raise ValueError('Upload a valid JPEG selfie.') from exc


class ServerTimeAPI(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        now = timezone.now()
        now = now.replace(microsecond=now.microsecond // 1000 * 1000)
        epoch = datetime(1970, 1, 1, tzinfo=datetime_timezone.utc)
        return Response({
            'success': True,
            'utc_time': now.astimezone(datetime_timezone.utc).isoformat(timespec='milliseconds'),
            'ist_time': now.astimezone(IST).isoformat(timespec='milliseconds'),
            'timestamp_ms': (now - epoch) // timedelta(milliseconds=1),
            'timezone': IST.key,
            'utc_offset': '+05:30',
        }, headers={'Cache-Control': 'no-store'})


class AttendanceSelfieAPI(APIView):
    authentication_classes = [DiracPulseJWTAuthentication, CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, punch_id):
        punches = AttendancePunch.objects.filter(pk=punch_id, selfie__isnull=False)
        if _diracpulse(request):
            punches = punches.filter(employee__user=request.user, employee__status='active')
        elif not _admin(request.user):
            punches = punches.filter(employee__user=request.user)
        selfie = punches.values_list('selfie', flat=True).first()
        if selfie is None:
            return Response({'detail': 'Selfie not found.'}, status=404)
        response = HttpResponse(bytes(selfie), content_type='image/jpeg')
        response['Cache-Control'] = 'private, no-store'
        response['X-Content-Type-Options'] = 'nosniff'
        return response


def _admin(user):
    return bool(user and user.is_authenticated and (
        user.is_staff or user.is_superuser or getattr(user, 'is_admin', False)
    ))


def _employee(user):
    try:
        return user.employee_profile
    except (AttributeError, EmployeeProfile.DoesNotExist):
        return None


def _valid_location(data):
    try:
        lat = float(data.get('latitude', data.get('lat')))
        lng = float(data.get('longitude', data.get('lng')))
        accuracy = float(data['accuracy'])
    except (KeyError, TypeError, ValueError):
        return None, 'Latitude, longitude, and accuracy are required.'
    if not all(math.isfinite(x) for x in (lat, lng, accuracy)):
        return None, 'Location values must be finite numbers.'
    if not -90 <= lat <= 90 or not -180 <= lng <= 180:
        return None, 'Coordinates are outside valid ranges.'
    if accuracy <= 0 or accuracy > 50:
        return None, 'GPS accuracy must be 50 meters or better.'
    return (Decimal(str(lat)), Decimal(str(lng)), accuracy), None


def _format_punch(punch):
    corrected = getattr(punch, 'checkout_correction', None) is not None
    return {
        'id': punch.pk, 'type': punch.punch_type, 'timestamp': punch.timestamp,
        'latitude': str(punch.lat) if punch.lat is not None else None,
        'longitude': str(punch.lng) if punch.lng is not None else None,
        'work_mode': punch.work_mode, 'has_selfie': punch.work_mode is not None and not corrected,
        'accuracy': punch.accuracy, 'location': punch.address or None,
        'location_capture_timestamp': None if corrected else punch.location_captured_at or punch.timestamp,
        'corrected': corrected,
    }


def _workday_record(employee, day, punches=None, approved_leave_days=None, *, now=None, include_audit=False):
    now = now or timezone.now()
    punches = list(punches if punches is not None else PUNCHES.filter(employee=employee, date=day).order_by('timestamp', 'id'))
    sessions = {}
    checkin = checkout = previous = None
    elapsed = 0
    for punch in punches:
        if punch.punch_type == 'in':
            checkin = checkin or punch
            sessions[punch.pk] = {
                'id': punch.pk, 'work_mode': punch.work_mode,
                'check_in': _format_punch(punch), 'check_out': None, 'working_seconds': 0,
                'checkout_deadline': _punch_deadline(punch),
            }
        else:
            checkout = punch
            # Existing punches predate the explicit link. Pair adjacent legacy events only.
            paired_id = punch.check_in_id or (previous.pk if previous and previous.punch_type == 'in' else None)
            session = sessions.get(paired_id)
            if session and session['check_out'] is None:
                duration = max(0, (punch.timestamp - session['check_in']['timestamp']).total_seconds())
                session.update(check_out=_format_punch(punch), working_seconds=int(duration))
                correction = getattr(punch, 'checkout_correction', None)
                if include_audit and correction:
                    session['correction'] = {
                        'reason': correction.reason, 'administrator': correction.administrator_identity,
                        'corrected_at': correction.corrected_at,
                    }
                elapsed += duration
        previous = punch
    open_session = None
    missing_checkout = False
    for session in sessions.values():
        if session['check_out']:
            session['status'] = 'checked_out'
        elif now >= session['checkout_deadline']:
            session['status'] = 'missing_checkout'
            missing_checkout = True
        else:
            session['status'] = 'checked_in'
            open_session = session
    status_value = 'present' if checkin else 'absent'
    if missing_checkout:
        status_value = 'missing_checkout'
    elif open_session:
        status_value = 'checked_in'
    leave = day in approved_leave_days if approved_leave_days is not None else LeaveRequest.objects.filter(employee=employee, status='approved', start_date__lte=day, end_date__gte=day).exists()
    if not checkin and leave:
        status_value = 'leave'
    elif not checkin and day.weekday() >= 5:
        status_value = 'weekly_off'
    return {
        'date': day.isoformat(), 'check_in': _format_punch(checkin) if checkin else None,
        'check_out': _format_punch(checkout) if checkout else None,
        'working_seconds': int(elapsed), 'working_hours': round(elapsed / 3600, 2),
        'sessions': list(sessions.values()), 'open_session': open_session,
        'status': status_value,
        'late_arrival': bool(checkin and checkin.timestamp.astimezone(IST).time() > REPORTING_TIME_IST),
    }


def _range(query):
    today = _attendance_day()
    period = query.get('period', 'month')
    try:
        if period == 'day':
            start = end = date.fromisoformat(query.get('date', today.isoformat()))
        elif period == 'week':
            focus = date.fromisoformat(query.get('date', today.isoformat()))
            start = focus - timedelta(days=focus.weekday())
            end = start + timedelta(days=6)
        elif period == 'custom':
            start = date.fromisoformat(query['start_date'])
            end = date.fromisoformat(query['end_date'])
        else:
            month = date.fromisoformat(query.get('month', today.strftime('%Y-%m')) + '-01')
            start = month
            end = (month.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
    except (ValueError, KeyError):
        return None, None, 'Invalid date range.'
    if end < start or (end - start).days > 366:
        return None, None, 'Date range must be ordered and no longer than one year.'
    return start, end, None


def _summary(employee, start, end, *, now=None, include_audit=False):
    now = now or timezone.now()
    punches = PUNCHES.filter(employee=employee, date__range=(start, end)).order_by('date', 'timestamp', 'id')
    by_day = {}
    for p in punches:
        by_day.setdefault(p.date, []).append(p)
    approved_leave_days = set()
    for leave in LeaveRequest.objects.filter(employee=employee, status='approved', start_date__lte=end, end_date__gte=start).only('start_date', 'end_date'):
        leave_day = max(start, leave.start_date)
        while leave_day <= min(end, leave.end_date):
            approved_leave_days.add(leave_day)
            leave_day += timedelta(days=1)
    rows = []
    day = start
    today = _attendance_day(now)
    while day <= min(end, today):
        if day.weekday() < 5 or by_day.get(day):
            rows.append(_workday_record(employee, day, by_day.get(day, []), approved_leave_days, now=now, include_audit=include_audit))
        day += timedelta(days=1)
    totals = {
        'working_days': sum(r['status'] in ('present', 'missing_checkout', 'checked_in') for r in rows),
        'present_days': sum(r['status'] in ('present', 'missing_checkout', 'checked_in') for r in rows),
        'absent_days': sum(r['status'] == 'absent' and date.fromisoformat(r['date']) < today for r in rows),
        'late_arrival_days': sum(r['late_arrival'] for r in rows),
        'leave_days': sum(r['status'] == 'leave' for r in rows),
        'weekly_off_days': sum(r['status'] == 'weekly_off' for r in rows),
        'incomplete_days': sum(r['status'] == 'missing_checkout' for r in rows),
        'missing_checkout_days': sum(r['status'] == 'missing_checkout' for r in rows),
        'working_hours': round(sum(r['working_seconds'] for r in rows) / 3600, 2),
    }
    totals['average_daily_working_hours'] = round(
        totals['working_hours'] / totals['present_days'], 2
    ) if totals['present_days'] else 0
    return rows, totals


class EmployeeAttendanceAPI(APIView):
    authentication_classes = [DiracPulseJWTAuthentication, CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]
    resource = None
    action = None

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response['Cache-Control'] = 'private, no-store'
        return response

    def get(self, request, resource=None, action=None):
        if action:
            return Response(status=405)
        resource = resource or self.resource
        employee = _employee(request.user)
        if not employee or (_diracpulse(request) and employee.status != 'active'):
            return Response({'detail': 'Active employee account required.'}, status=status.HTTP_403_FORBIDDEN)
        if resource == 'office':
            office = _office()
            if office is None:
                return Response({'detail': 'An office geofence has not been configured.'}, status=503)
            return Response({
                'latitude': float(office.latitude), 'longitude': float(office.longitude),
                'radiusMeters': office.radius_meters,
            })
        now = timezone.now()
        today = _attendance_day(now)
        if resource == 'today':
            record = _workday_record(employee, today, now=now)
            if record['open_session']:
                record['active_record'] = dict(record)
                record['active_since'] = record['open_session']['check_in']['timestamp']
            return Response(record)
        start, end, error = _range(request.query_params)
        if error:
            return Response({'detail': error}, status=400)
        rows, totals = _summary(employee, start, end, now=now)
        if resource == 'summary':
            return Response({'start_date': start, 'end_date': end, **totals})
        rows.reverse()
        paginator = DefaultPageNumberPagination()
        page = paginator.paginate_queryset(rows, request, view=self)
        return paginator.get_paginated_response({'results': page, 'summary': totals, 'start_date': start, 'end_date': end})

    def post(self, request, action=None, resource=None):
        action = action or self.action
        if action not in ('check-in', 'check-out'):
            return Response(status=405)
        employee = _employee(request.user)
        if not employee:
            return Response({'detail': 'Employee account required.'}, status=status.HTTP_403_FORBIDDEN)
        data = request.data
        if not isinstance(data, Mapping):
            return Response({'detail': 'Attendance data must be an object.'}, status=400)
        mobile = (
            _diracpulse(request) or 'work_mode' in data
            or (request.content_type or '').startswith('multipart/form-data')
        )
        work_mode = data.get('work_mode') if mobile else None
        if employee.status != 'active':
            return Response({'detail': 'An active employee account is required.'}, status=403)
        submission_digest = None
        if mobile and data.get('idempotent_submission') == '1':
            upload = request.FILES.get('selfie')
            if upload is None or not 0 < upload.size <= MAX_SELFIE_BYTES:
                return Response({'detail': 'A JPEG selfie of at most 2 MB is required.'}, status=400)
            fields = ('work_mode', 'latitude', 'longitude', 'accuracy', 'location_capture_timestamp', 'address', 'check_in_id')
            values = [data.get(field) for field in fields]
            if any(value is not None and not isinstance(value, str) for value in values):
                return Response({'detail': 'Invalid attendance fields.'}, status=400)
            digest = hashlib.sha256(json.dumps([action, *values]).encode())
            for chunk in upload.chunks():
                digest.update(chunk)
            upload.seek(0)
            submission_digest = digest.hexdigest()
            existing = PUNCHES.filter(employee=employee, submission_digest=submission_digest).first()
            if existing:
                return _punch_response(employee, existing, mobile)
        coords, error = _valid_location(data)
        if error:
            return Response({'detail': error}, status=400)
        kind = 'in' if action == 'check-in' else 'out'
        selfie = None
        address = f"{coords[0]},{coords[1]}"
        if mobile and work_mode not in WORK_MODES:
            return Response({'detail': 'A valid work mode is required.'}, status=400)
        office = _office()
        if office is None:
            return Response({'detail': 'An office geofence has not been configured.'}, status=503)
        distance = _office_distance(coords, office)
        if distance > office.radius_meters:
            return Response({'detail': 'You are outside the office attendance radius.'}, status=400)
        if mobile:
            raw_address = data.get('address', '')
            if not isinstance(raw_address, str) or len(raw_address) > 500 or '\x00' in raw_address:
                return Response({'detail': 'Invalid location address.'}, status=400)
            address = raw_address.strip() or address
            try:
                selfie = _selfie_bytes(request.FILES.get('selfie'))
            except ValueError as exc:
                return Response({'detail': str(exc)}, status=400)
        now = timezone.now()
        captured_at = now
        raw_capture_timestamp = data.get('location_capture_timestamp')
        if mobile and raw_capture_timestamp is None:
            return Response({'detail': 'A fresh location capture timestamp is required.'}, status=400)
        if raw_capture_timestamp is not None:
            try:
                captured_at = datetime.fromtimestamp(float(raw_capture_timestamp) / 1000, tz=datetime_timezone.utc)
            except (TypeError, ValueError, OverflowError, OSError):
                return Response({'detail': 'Location capture timestamp is invalid.'}, status=400)
            if abs((now - captured_at).total_seconds()) > 60:
                return Response({'detail': 'Location must be captured immediately before the attendance action.'}, status=400)
        with transaction.atomic():
            # Lock the employee row to serialize simultaneous punches.
            locked_employee = EmployeeProfile.objects.select_for_update().get(pk=employee.pk)
            if locked_employee.status != 'active':
                return Response({'detail': 'An active employee account is required.'}, status=403)
            if submission_digest:
                existing = PUNCHES.filter(employee=employee, submission_digest=submission_digest).first()
                if existing:
                    return _punch_response(employee, existing, mobile)
            now = timezone.now()
            if mobile and abs((now - captured_at).total_seconds()) > 60:
                return Response({'detail': 'Location must be captured immediately before the attendance action.'}, status=400)
            previous = PUNCHES.filter(employee=employee).order_by('-timestamp', '-id').first()
            day = _attendance_day(now)
            deadline = _checkout_deadline(day, settings.ATTENDANCE_DAILY_CUTOFF_IST)
            open_checkin = previous if previous and previous.punch_type == 'in' else None
            if previous and now < previous.timestamp:
                return Response({'detail': 'The server clock is behind your last attendance event. Try again.'}, status=409)
            if kind == 'in':
                if open_checkin and now < _punch_deadline(open_checkin):
                    return Response({'detail': 'You are already checked in.'}, status=409)
                if now >= deadline:
                    return Response({'detail': 'The attendance cutoff has passed. Check in on the next workday.'}, status=409)
            elif not open_checkin:
                return Response({'detail': 'Check-in is required before check-out.'}, status=409)
            elif now >= _punch_deadline(open_checkin):
                return Response({'detail': 'The attendance cutoff has passed. Contact an administrator to correct the missing check-out.'}, status=409)
            if kind == 'out' and mobile and str(data.get('check_in_id')) != str(previous.pk):
                return Response({'detail': 'The active check-in changed. Refresh and try again.'}, status=409)
            punch_date = previous.date if kind == 'out' else day
            if kind == 'out' and mobile and previous.work_mode:
                work_mode = previous.work_mode
            punch = AttendancePunch.objects.create(
                employee=employee, employee_code=employee.employee_id,
                punch_type=kind, timestamp=now, date=punch_date,
                check_in=previous if kind == 'out' else None,
                lat=coords[0], lng=coords[1], accuracy=coords[2],
                location_captured_at=captured_at,
                address=address, attendance_status='present',
                work_mode=work_mode, selfie=selfie, distance_from_office=distance,
                submission_digest=submission_digest, checkout_deadline=deadline if kind == 'in' else None,
            )
            return _punch_response(employee, punch, mobile)


def _punch_response(employee, punch, mobile):
    kind = punch.punch_type
    payload = {'message': 'Check-in recorded.' if kind == 'in' else 'Check-out recorded.', 'punch': _format_punch(punch)}
    if mobile:
        payload['record'] = _workday_record(employee, punch.date)
    return Response(payload, status=201)


class AdminAttendanceAPI(APIView):
    permission_classes = [IsAuthenticated]
    summary_only = False

    def get(self, request, employee_id=None, summary_only=False):
        if not _admin(request.user):
            return Response({'detail': 'Administrator access required.'}, status=403)
        start, end, error = _range(request.query_params)
        if error:
            return Response({'detail': error}, status=400)
        profiles = EmployeeProfile.objects.select_related('user').all()
        if employee_id is not None:
            profiles = profiles.filter(pk=employee_id)
        search = request.query_params.get('search', '').strip()
        if search:
            profiles = profiles.filter(Q(user__firstname__icontains=search) | Q(user__lastname__icontains=search) | Q(user__email__icontains=search) | Q(employee_id__icontains=search))
        dept = request.query_params.get('department')
        if dept:
            profiles = profiles.filter(department__iexact=dept)
        designation = request.query_params.get('designation')
        if designation:
            profiles = profiles.filter(designation__icontains=designation)
        ordering = request.query_params.get('ordering', '-date')
        if ordering not in ('date', '-date', 'employee', '-employee'):
            ordering = 'date'
        results = []
        summary = {'total_employees': profiles.count(), 'present': 0, 'absent': 0, 'checked_in': 0, 'checked_out': 0, 'leave': 0, 'working_hours': 0}
        now = timezone.now()
        wanted_status = request.query_params.get('status')
        if wanted_status == 'incomplete':
            wanted_status = 'missing_checkout'
        conditions = {
            name for name in ('missing_checkout', 'late_arrivals', 'absent')
            if request.query_params.get(name) in ('1', 'true')
        }
        for profile in profiles:
            rows, totals = _summary(profile, start, end, now=now, include_audit=True)
            if request.query_params.get('period', 'month') == 'day':
                rows = rows[-1:] if rows else []
            joined_on = _attendance_day(profile.user.date_joined)
            for row in rows:
                day = date.fromisoformat(row['date'])
                if row['status'] == 'absent':
                    if profile.status != 'active' or not profile.user.is_active or day < joined_on:
                        continue
                    if day in settings.ATTENDANCE_HOLIDAYS_IST:
                        row['status'] = 'holiday'
                    elif now < _checkout_deadline(day, settings.ATTENDANCE_DAILY_CUTOFF_IST):
                        row['status'] = 'pending'
                    else:
                        summary['absent'] += 1
                row['employee'] = {'id': profile.pk, 'employee_id': profile.employee_id, 'name': f"{profile.user.firstname or ''} {profile.user.lastname or ''}".strip(), 'email': profile.user.email, 'department': profile.department, 'designation': profile.designation}
                row['employee_id'] = profile.employee_id
                if wanted_status == 'checked_in' and not row['open_session']:
                    continue
                if wanted_status == 'checked_out' and not row['check_out']:
                    continue
                if wanted_status and wanted_status not in ('checked_in', 'checked_out') and row['status'] != wanted_status:
                    continue
                if conditions and not (
                    row['status'] in conditions or ('late_arrivals' in conditions and row['late_arrival'])
                ):
                    continue
                if row['check_in']:
                    summary['checked_in'] += 1
                if row['check_out']:
                    summary['checked_out'] += 1
                results.append(row)
            summary['present'] += totals['present_days']
            summary['leave'] += totals['leave_days']
            summary['working_hours'] += totals['working_hours']
        if summary_only:
            return Response({'summary': summary, 'start_date': start, 'end_date': end})
        if ordering.lstrip('-') == 'employee':
            results.sort(key=lambda row: row['employee']['name'].casefold(), reverse=ordering.startswith('-'))
        else:
            results.sort(key=lambda row: (row['date'], row['employee']['name'].casefold()), reverse=ordering.startswith('-'))
        paginator = DefaultPageNumberPagination()
        page = paginator.paginate_queryset(results, request, view=self)
        response = paginator.get_paginated_response({'results': page, 'summary': summary, 'start_date': start, 'end_date': end})
        return response


class AdminAttendanceCorrectionAPI(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, check_in_id):
        if not _admin(request.user) or _diracpulse(request):
            return Response({'detail': 'Administrator access required.'}, status=403)
        data = request.data
        reason = data.get('reason') if isinstance(data, Mapping) else None
        checkout_value = data.get('checkout_at') if isinstance(data, Mapping) else None
        try:
            checkout_at = parse_datetime(checkout_value) if isinstance(checkout_value, str) else None
        except ValueError:
            checkout_at = None
        if not isinstance(reason, str) or not 0 < len(reason.strip()) <= 500 or '\x00' in reason:
            return Response({'detail': 'Enter a correction reason of up to 500 characters.'}, status=400)
        if checkout_at is None or timezone.is_naive(checkout_at):
            return Response({'detail': 'Enter a check-out date and time with a timezone.'}, status=400)
        check_in = PUNCHES.filter(pk=check_in_id, punch_type='in').first()
        if not check_in:
            return Response({'detail': 'Check-in not found.'}, status=404)
        with transaction.atomic():
            employee = EmployeeProfile.objects.select_for_update().get(pk=check_in.employee_id)
            now = timezone.now()
            record = _workday_record(employee, check_in.date, now=now)
            missing = next((session for session in record['sessions'] if session['id'] == check_in_id), None)
            if missing is None or missing['status'] != 'missing_checkout':
                return Response({'detail': 'Only a missing check-out can be corrected.'}, status=409)
            following = PUNCHES.filter(employee=employee, punch_type='in', timestamp__gt=check_in.timestamp).order_by('timestamp', 'pk').first()
            deadline = _punch_deadline(check_in)
            if not check_in.timestamp < checkout_at < deadline or (following and checkout_at >= following.timestamp):
                return Response({'detail': 'Check-out must be after check-in and before the daily deadline or next check-in.'}, status=400)
            checkout = AttendancePunch.objects.create(
                employee=employee, employee_code=employee.employee_id, punch_type='out',
                timestamp=checkout_at, date=check_in.date, check_in=check_in, work_mode=check_in.work_mode,
            )
            AttendanceCheckoutCorrection.objects.create(
                checkout=checkout, administrator=request.user, administrator_identity=request.user.get_username(),
                reason=reason.strip(),
            )
            return Response(_workday_record(employee, check_in.date, now=now, include_audit=True), status=201)
