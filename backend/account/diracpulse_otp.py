"""Employee OTP challenge lifecycle shared by app and password-based sign-in."""

import logging
import re
import uuid
from datetime import timedelta
from math import ceil

from django.conf import settings
from django.db import connection, transaction
from django.db.models import F, Func, Value
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac
from django.views.decorators.debug import sensitive_variables

from account import msg91_service
from account.diracpulse_sessions import password_fingerprint
from account.employee_models import (
    DiracPulseOTPChallenge, DiracPulseOTPRateLimit, EmployeeProfile,
)

logger = logging.getLogger('account.otp.lifecycle')

PHONE_PATTERN = re.compile(r'(?:\+?91)?([6-9][0-9]{9})')
PHONE_SEPARATORS = r'[[:space:]()-]'
HOUR = 3600


class OTPError(Exception):
    def __init__(self, code, detail, status=400, retry_after=None):
        self.code = code
        self.detail = detail
        self.status = status
        self.retry_after = retry_after
        super().__init__(code)


def normalize_phone(value):
    match = PHONE_PATTERN.fullmatch(re.sub(r'[\s()-]', '', value))
    if not match:
        raise OTPError('invalid_phone', 'Enter a valid Indian mobile number.')
    return '+91' + match[1]


def _key(kind, value):
    return salted_hmac('employee.otp.' + kind, value, algorithm='sha256').hexdigest()


@transaction.atomic
def throttle(kind, value, limit):
    now = timezone.now()
    bucket, _ = DiracPulseOTPRateLimit.objects.select_for_update().get_or_create(
        key=_key(kind, value), defaults={'expires_at': now},
    )
    # Use the clock after acquiring the lock so waiting requests remain ordered.
    now = timezone.now()
    cutoff = now.timestamp() - HOUR
    recent = [timestamp for timestamp in bucket.request_times if timestamp > cutoff]
    if len(recent) >= limit:
        raise OTPError('throttled', 'Too many OTP requests. Try again later.', 429,
                       ceil(recent[0] - cutoff))
    bucket.request_times = [*recent, now.timestamp()]
    bucket.count = len(bucket.request_times)
    bucket.expires_at = now + timedelta(seconds=HOUR)
    bucket.save(update_fields=['count', 'expires_at', 'request_times'])


def _employee_unavailable():
    logger.info('OTP employee validation result=rejected')
    return OTPError('employee_unavailable', 'Unable to sign in with these employee details.', 403)


def _eligible_employee(phone, lock=False):
    digits = phone[3:]
    employees = EmployeeProfile.objects.annotate(
        clean_phone=Func(F('phone'), Value(PHONE_SEPARATORS), Value(''), Value('g'),
                         function='REGEXP_REPLACE'),
    ).filter(clean_phone__in=(digits, '91' + digits, phone)).order_by('pk')
    employees = employees.select_related('user')
    if lock:
        employees = employees.select_for_update(of=('self', 'user'))
    matches = list(employees[:2])
    if len(matches) != 1:
        raise _employee_unavailable()
    employee = matches[0]
    user = employee.user
    if employee.status != 'active' or not user.is_active or any(
        (user.is_staff, user.is_admin, user.is_superuser)
    ):
        raise _employee_unavailable()
    logger.info('OTP employee validation result=eligible')
    return employee


def _lock_phone(phone):
    # Serialize SendOTP, Resend and Verify even before a challenge row exists.
    key = _key('challenge', phone)
    lock_id = int.from_bytes(bytes.fromhex(key[:16]), 'big', signed=True)
    with connection.cursor() as cursor:
        cursor.execute('SELECT pg_advisory_xact_lock(%s)', [lock_id])
    return key


def _remaining(until, now):
    return max(0, ceil((until - now).total_seconds()))


def _cooldown(challenge, now):
    if challenge and challenge.created_at and challenge.resend_at > now:
        raise OTPError('otp_cooldown', 'Wait before requesting another SMS.', 429,
                       _remaining(challenge.resend_at, now))


def _challenge(phone_key, client, challenge_id, now):
    challenge = DiracPulseOTPChallenge.objects.filter(pk=phone_key).first()
    if (
        not challenge or not challenge.sent_at
        or challenge.challenge_id != challenge_id or challenge.client != client
    ):
        raise OTPError('otp_expired', 'Request a new OTP.')
    if challenge.consumed:
        raise OTPError('otp_used', 'This code has already been used.', 409)
    if challenge.expires_at <= now:
        raise OTPError('otp_expired', 'The code has expired.')
    if challenge.attempts >= settings.OTP_MAX_ATTEMPTS:
        raise OTPError('otp_attempts_exhausted', 'Too many verification attempts.', 429)
    return challenge


def _check_owner(challenge, employee):
    if challenge.employee_id != employee.pk or not constant_time_compare(
        challenge.credential_key, password_fingerprint(employee.user)
    ):
        raise _employee_unavailable()


def _provider_error(operation, error):
    logger.info('MSG91 %s rejected category=%s', operation, error.code)
    if error.code == 'invalid':
        return OTPError('invalid_otp', 'The code could not be verified.')
    if error.code == 'expired':
        return OTPError('otp_expired', 'The code has expired.')
    if error.code == 'resends_exhausted':
        return OTPError('otp_resends_exhausted', 'The resend limit has been reached.', 429)
    logger.warning('MSG91 %s failed (%s)', operation, error.code)
    status = 504 if error.code == 'timeout' else 503
    detail = 'The SMS provider timed out.' if status == 504 else 'SMS verification is temporarily unavailable.'
    return OTPError('sms_unavailable', detail, status)


def challenge_payload(challenge):
    now = timezone.now()
    return {
        'challenge_id': str(challenge.challenge_id),
        'expires_in': _remaining(challenge.expires_at, now),
        'resend_after': _remaining(challenge.resend_at, now),
        'resends_remaining': max(0, settings.OTP_MAX_RESENDS - challenge.resends),
    }


def request_otp(phone, client, authenticated_user=None):
    key = _lock_phone(phone)
    now = timezone.now()
    employee = _eligible_employee(phone)
    if client == 'legacy' and (
        authenticated_user.pk != employee.user_id or
        not constant_time_compare(password_fingerprint(authenticated_user), password_fingerprint(employee.user))
    ):
        raise _employee_unavailable()
    _cooldown(DiracPulseOTPChallenge.objects.filter(pk=key).first(), now)
    throttle('phone-send', phone, settings.OTP_PHONE_REQUESTS_PER_HOUR)

    challenge, _ = DiracPulseOTPChallenge.objects.update_or_create(pk=key, defaults={
        'challenge_id': uuid.uuid4(), 'employee': employee, 'client': client,
        'created_at': now, 'sent_at': None, 'verified_at': None, 'consumed': False,
        'expires_at': now + timedelta(minutes=settings.MSG91_OTP_EXPIRY),
        'resend_at': now + timedelta(seconds=settings.OTP_RESEND_COOLDOWN_SECONDS),
        'attempts': 0, 'resends': 0, 'credential_key': password_fingerprint(employee.user),
        'provider_request_id': '',
    })
    try:
        challenge.provider_request_id = msg91_service.send_otp(phone)
    except msg91_service.MSG91Error as error:
        # Delivery may have reached MSG91. Keep the cooldown and leave the
        # replacement challenge unusable until a future, confirmed send.
        raise _provider_error('send', error) from None
    challenge.sent_at = timezone.now()
    challenge.save(update_fields=['provider_request_id', 'sent_at'])
    return challenge, employee


def resend_otp(phone, client, challenge_id):
    key = _lock_phone(phone)
    now = timezone.now()
    challenge = _challenge(key, client, challenge_id, now)
    employee = _eligible_employee(phone)
    _check_owner(challenge, employee)
    _cooldown(challenge, now)
    if challenge.resends >= settings.OTP_MAX_RESENDS:
        raise OTPError('otp_resends_exhausted', 'The resend limit has been reached.', 429)
    throttle('phone-send', phone, settings.OTP_PHONE_REQUESTS_PER_HOUR)
    challenge.resend_at = now + timedelta(seconds=settings.OTP_RESEND_COOLDOWN_SECONDS)
    challenge.resends += 1
    challenge.save(update_fields=['resend_at', 'resends'])
    try:
        msg91_service.resend_otp(phone)
    except msg91_service.MSG91Error as error:
        if error.code == 'expired':
            challenge.expires_at = timezone.now()
            challenge.save(update_fields=['expires_at'])
        raise _provider_error('resend', error) from None
    challenge.challenge_id = uuid.uuid4()
    challenge.sent_at = timezone.now()
    challenge.save(update_fields=['challenge_id', 'sent_at'])
    return challenge, employee


@sensitive_variables()
def verify_otp(phone, client, challenge_id, otp):
    key = _lock_phone(phone)
    challenge = _challenge(key, client, challenge_id, timezone.now())
    _check_owner(challenge, _eligible_employee(phone))
    challenge.attempts += 1
    challenge.save(update_fields=['attempts'])
    try:
        msg91_service.verify_otp(phone, otp)
    except msg91_service.MSG91Error as error:
        if error.code in ('expired', 'timeout', 'unavailable'):
            # An indeterminate verification might already have consumed the
            # provider code. Require a new challenge before authenticating.
            challenge.expires_at = timezone.now()
            challenge.save(update_fields=['expires_at'])
        if error.code == 'invalid' and challenge.attempts >= settings.OTP_MAX_ATTEMPTS:
            raise OTPError('otp_attempts_exhausted', 'Too many verification attempts.', 429) from None
        raise _provider_error('verify', error) from None
    now = timezone.now()
    if challenge.expires_at <= now:
        raise OTPError('otp_expired', 'The code has expired.')
    challenge.consumed = True
    challenge.verified_at = now
    challenge.save(update_fields=['consumed', 'verified_at'])
    employee = _eligible_employee(phone, lock=True)
    _check_owner(challenge, employee)
    return employee
