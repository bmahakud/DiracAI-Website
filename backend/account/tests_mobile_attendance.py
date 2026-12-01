from contextlib import nullcontext
from datetime import datetime, timedelta
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import patch

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework.test import APIClient



class MobileAttendanceTests(SimpleTestCase):
    def setUp(self):
        self.client = APIClient()
        self.punch_url = '/api/attendance/check-in/'

    def sign_in_for_punch(self):
        employee = SimpleNamespace(pk=1, status='active', employee_id='test')
        user = SimpleNamespace(is_authenticated=True, employee_profile=employee)
        self.client.force_authenticate(user, {'diracpulse': True})

    def test_server_time_values_agree_and_are_not_cacheable(self):
        response = self.client.get('/api/server-time/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response['Cache-Control'])
        payload = response.json()
        self.assertEqual(payload['timezone'], 'Asia/Kolkata')
        self.assertEqual(payload['utc_offset'], '+05:30')
        utc = datetime.fromisoformat(payload['utc_time'])
        ist = datetime.fromisoformat(payload['ist_time'])
        self.assertEqual(utc, ist)
        self.assertEqual(round(utc.timestamp() * 1000), payload['timestamp_ms'])

    def test_guest_cannot_punch_or_view_a_selfie(self):
        self.assertEqual(self.client.post(self.punch_url).status_code, 401)
        self.assertEqual(self.client.get('/api/attendance/punches/1/selfie/').status_code, 401)

    def test_web_session_rejects_a_foreign_origin(self):
        result = self.client.post('/api/employee/session/refresh/', HTTP_ORIGIN='https://example.invalid')
        self.assertEqual(result.status_code, 403)

    def test_low_accuracy_is_rejected_before_geofence_lookup(self):
        self.sign_in_for_punch()
        response = self.client.post(self.punch_url, {
            'latitude': '0', 'longitude': '0', 'accuracy': '51',
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('accuracy', response.json()['detail'])

    @patch('account.attendance_views._office_distance', return_value=51)
    @patch('account.attendance_views._office', return_value=SimpleNamespace(radius_meters=50))
    def test_outside_geofence_is_rejected(self, office, distance):
        self.sign_in_for_punch()
        response = self.client.post(self.punch_url, {
            'work_mode': 'on_site', 'latitude': '0', 'longitude': '0', 'accuracy': '10',
        }, format='multipart')
        self.assertEqual(response.status_code, 400)
        self.assertIn('radius', response.json()['detail'])

    @patch('account.attendance_views._office_distance', return_value=0)
    @patch('account.attendance_views._office', return_value=SimpleNamespace(radius_meters=50))
    def test_invalid_image_and_stale_gps_are_rejected(self, office, distance):
        self.sign_in_for_punch()
        fields = {'work_mode': 'on_site', 'latitude': '0', 'longitude': '0', 'accuracy': '10'}
        invalid = SimpleUploadedFile('selfie.jpg', b'not an image', content_type='image/jpeg')
        response = self.client.post(self.punch_url, {**fields, 'selfie': invalid}, format='multipart')
        self.assertIn('JPEG', response.json()['detail'])
        jpeg = BytesIO()
        Image.new('RGB', (2, 2)).save(jpeg, 'JPEG')
        photo = SimpleUploadedFile('selfie.jpg', jpeg.getvalue(), content_type='image/jpeg')
        stale = timezone.now() - timedelta(minutes=3)
        response = self.client.post(self.punch_url, {
            **fields, 'selfie': photo, 'location_capture_timestamp': str(round(stale.timestamp() * 1000)),
        }, format='multipart')
        self.assertEqual(response.status_code, 400)
        self.assertIn('immediately', response.json()['detail'])

    @patch('account.attendance_views.transaction.atomic', return_value=nullcontext())
    @patch('account.attendance_views.EmployeeProfile.objects.select_for_update')
    @patch('account.attendance_views.PUNCHES')
    @patch('account.attendance_views._selfie_bytes', return_value=b'validated-photo')
    @patch('account.attendance_views._office_distance', return_value=0)
    @patch('account.attendance_views._office', return_value=SimpleNamespace(radius_meters=50))
    def test_duplicate_checkin_and_checkout_without_session_are_conflicts(
        self, office, distance, selfie, punches, select_for_update, atomic,
    ):
        self.sign_in_for_punch()
        select_for_update.return_value.get.return_value = SimpleNamespace(status='active')
        first = punches.filter.return_value.order_by.return_value.first
        instant = timezone.now()
        first.return_value = SimpleNamespace(punch_type='in', timestamp=instant, checkout_deadline=instant + timedelta(hours=1))
        fields = {
            'work_mode': 'on_site', 'latitude': '0', 'longitude': '0', 'accuracy': '10',
            'location_capture_timestamp': str(round(timezone.now().timestamp() * 1000)),
        }
        self.assertEqual(self.client.post(self.punch_url, fields, format='multipart').status_code, 409)
        first.return_value = None
        response = self.client.post('/api/attendance/check-out/', fields, format='multipart')
        self.assertEqual(response.status_code, 409)
        first.return_value = SimpleNamespace(pk=2, punch_type='in', timestamp=instant - timedelta(seconds=1), checkout_deadline=instant + timedelta(hours=1))
        response = self.client.post('/api/attendance/check-out/', {
            **fields, 'check_in_id': '1',
        }, format='multipart')
        self.assertEqual(response.status_code, 409)
        self.assertIn('changed', response.json()['detail'])

    @patch('account.attendance_views.transaction.atomic', return_value=nullcontext())
    @patch('account.attendance_views.EmployeeProfile.objects.select_for_update')
    @patch('account.attendance_views.AttendancePunch.objects.create')
    @patch('account.attendance_views.PUNCHES')
    @patch('account.attendance_views.LeaveRequest.objects.filter')
    @patch('account.attendance_views._office_distance', return_value=0)
    @patch('account.attendance_views._office', return_value=SimpleNamespace(radius_meters=50))
    def test_two_sessions_preserve_punches_and_exclude_break(
        self, office, distance, leaves, punches, create_punch, lock, atomic,
    ):
        self.sign_in_for_punch()
        lock.return_value.get.return_value = SimpleNamespace(status='active')
        leaves.return_value.exists.return_value = False
        events = []
        punches.filter.return_value.order_by.side_effect = lambda *order: (
            SimpleNamespace(first=lambda: events[-1] if events else None) if order[0].startswith('-') else events
        )
        start = datetime.fromisoformat('2026-11-25T09:00:00+05:30')

        def store(check_in, **data):
            event = SimpleNamespace(
                pk=len(events) + 1, check_in_id=check_in.pk if check_in else None, **data,
            )
            events.append(event)
            return event

        create_punch.side_effect = store
        for index, (kind, elapsed_minutes) in enumerate([
            ('check-in', 0), ('check-out', 150), ('check-in', 180), ('check-out', 300),
        ]):
            instant = start + timedelta(minutes=elapsed_minutes)
            jpeg = BytesIO()
            Image.new('RGB', (16, 16), (index * 60, 40, 120)).save(jpeg, 'JPEG')
            payload = {
                'work_mode': 'wfh' if index >= 2 else 'on_site',
                'latitude': '0', 'longitude': '0', 'accuracy': '10',
                'location_capture_timestamp': str(round(instant.timestamp() * 1000)),
                'selfie': SimpleUploadedFile('selfie.jpg', jpeg.getvalue(), content_type='image/jpeg'),
            }
            if kind == 'check-out':
                payload['check_in_id'] = str(events[-1].pk)
            with patch('account.attendance_views.timezone.now', return_value=instant):
                response = self.client.post(f'/api/attendance/{kind}/', payload, format='multipart')
            self.assertEqual(response.status_code, 201, response.json())
            row = response.json()['record']
            if index == 2:
                self.assertEqual(row['open_session']['id'], 3)
                self.assertEqual(row['working_seconds'], 9_000)
        self.assertIsNone(row['open_session'])
        self.assertEqual(row['working_seconds'], 16_200)
        self.assertEqual([entry['id'] for entry in row['sessions']], [1, 3])
        self.assertEqual([entry['check_out']['id'] for entry in row['sessions']], [2, 4])
        self.assertEqual([entry['work_mode'] for entry in row['sessions']], ['on_site', 'wfh'])
        self.assertEqual(len({event.selfie for event in events}), 4)
        with patch('account.attendance_views.timezone.now', return_value=instant):
            restored = self.client.get('/api/attendance/today/').json()
        self.assertEqual(restored['sessions'], row['sessions'])

    def test_selfie_encoding_preserves_left_and_right(self):
        from account.attendance_views import _selfie_bytes

        image = Image.new('RGB', (48, 24), (20, 60, 200))
        image.paste((220, 40, 30), (0, 0, 24, 24))
        jpeg = BytesIO()
        image.save(jpeg, 'JPEG')
        upload = SimpleUploadedFile('selfie.jpg', jpeg.getvalue(), content_type='image/jpeg')
        with Image.open(BytesIO(_selfie_bytes(upload))) as stored:
            self.assertEqual(stored.size, (48, 24))
            self.assertGreater(stored.getpixel((8, 12))[0], 200)
            self.assertGreater(stored.getpixel((40, 12))[2], 180)
