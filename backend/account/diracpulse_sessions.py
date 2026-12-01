from datetime import timedelta
from uuid import UUID

from django.db import transaction
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.utils import datetime_from_epoch

from account.employee_models import DiracPulseSession


ACCESS_LIFETIME = timedelta(minutes=30)
REFRESH_LIFETIME = timedelta(days=60)


class DiracPulseRefreshToken(RefreshToken):
    lifetime = REFRESH_LIFETIME


class RotationReceiptToken(DiracPulseRefreshToken):
    def check_blacklist(self):
        # Rotation checks the blacklist under the session lock. A matching
        # receipt can retrieve an already-issued successor without rotating.
        pass


def password_fingerprint(user):
    return salted_hmac('diracpulse.password', user.password, algorithm='sha256').hexdigest()


def phone_fingerprint(phone):
    return salted_hmac('diracpulse.phone', phone.strip().removeprefix('+91'), algorithm='sha256').hexdigest()


def _rotation_key(jti):
    return salted_hmac('diracpulse.rotation', jti, algorithm='sha256').hexdigest()


def _tokens(refresh):
    access = refresh.access_token
    access.set_exp(from_time=datetime_from_epoch(refresh['iat']), lifetime=ACCESS_LIFETIME)
    return {
        'access': str(access), 'refresh': str(refresh), 'session_id': refresh['diracpulse_session'],
        'refresh_max_age': max(0, refresh['exp'] - int(timezone.now().timestamp())),
        'rotation_key': _rotation_key(refresh[api_settings.JTI_CLAIM]),
        'access_expires_in': max(0, int((datetime_from_epoch(access['exp']) - timezone.now()).total_seconds())),
    }


def _issue(session, user):
    # Set all claims before recording the token so outstanding-token metadata
    # and the signed token have the same mobile lifetime and identity.
    refresh = DiracPulseRefreshToken()
    user_id = getattr(user, api_settings.USER_ID_FIELD)
    refresh[api_settings.USER_ID_CLAIM] = user_id if isinstance(user_id, int) else str(user_id)
    refresh['diracpulse'] = True
    refresh['diracpulse_phone_login'] = True
    refresh['diracpulse_session'] = str(session.pk)
    session.previous_jti = session.current_jti
    session.current_jti = refresh[api_settings.JTI_CLAIM]
    session.expires_at = datetime_from_epoch(refresh['exp'])
    session.save()
    OutstandingToken.objects.create(
        user=user, jti=session.current_jti, token=str(refresh),
        created_at=refresh.current_time, expires_at=session.expires_at,
    )
    return _tokens(refresh)


@transaction.atomic
def start_session(user):
    employee = user.employee_profile
    session = DiracPulseSession(
        employee=employee,
        password_fingerprint=password_fingerprint(user),
        phone_fingerprint=phone_fingerprint(employee.phone),
    )
    return _issue(session, user)


def _session_id(token):
    try:
        if token.get('diracpulse') is True and token.get('diracpulse_phone_login') is True:
            return UUID(token['diracpulse_session'])
    except (KeyError, TypeError, ValueError, AttributeError):
        pass
    raise TokenError('Invalid DiracPulse session.')


def _valid_session(session, user):
    return (
        session.revoked_at is None and session.expires_at > timezone.now()
        and session.employee.user_id == user.pk and user.is_active
        and session.employee.status == 'active'
        and constant_time_compare(session.password_fingerprint, password_fingerprint(user))
        and constant_time_compare(session.phone_fingerprint, phone_fingerprint(session.employee.phone))
        and not BlacklistedToken.objects.filter(token__jti=session.current_jti).exists()
    )


def validate_access(token, user):
    session = DiracPulseSession.objects.select_related('employee').filter(pk=_session_id(token)).first()
    if session is None or not _valid_session(session, user):
        raise TokenError('Invalid DiracPulse session.')


def _read_refresh(value, key):
    refresh = RotationReceiptToken(value)
    session_id = _session_id(refresh)
    jti = refresh[api_settings.JTI_CLAIM]
    if not constant_time_compare(_rotation_key(jti), key):
        raise TokenError('Invalid DiracPulse session.')
    return session_id, jti, refresh


@transaction.atomic
def rotate_session(value, key):
    session_id, jti, refresh = _read_refresh(value, key)
    session = DiracPulseSession.objects.select_for_update().filter(pk=session_id).first()
    if session is None:
        raise TokenError('Invalid DiracPulse session.')
    user = session.employee.user
    refresh.check_exp(current_time=timezone.now())
    if not _valid_session(session, user):
        raise TokenError('Invalid DiracPulse session.')
    if jti == session.previous_jti:
        current = OutstandingToken.objects.filter(jti=session.current_jti).first()
        if current is None:
            raise TokenError('Invalid DiracPulse session.')
        return _tokens(DiracPulseRefreshToken(current.token))
    if jti != session.current_jti:
        raise TokenError('Invalid DiracPulse session.')
    refresh.blacklist()
    return _issue(session, user)


@transaction.atomic
def revoke_session(value, key):
    session_id, jti, _ = _read_refresh(value, key)
    session = DiracPulseSession.objects.select_for_update().filter(pk=session_id).first()
    if session and jti in (session.current_jti, session.previous_jti):
        _revoke(session)


def _revoke(session):
    session.revoked_at = timezone.now()
    session.save(update_fields=['revoked_at'])
    token = OutstandingToken.objects.using(session._state.db).filter(jti=session.current_jti).first()
    if token:
        BlacklistedToken.objects.using(session._state.db).get_or_create(token=token)


def revoke_employee_sessions(employee_id, using='default'):
    with transaction.atomic(using=using):
        sessions = DiracPulseSession.objects.using(using).select_for_update().filter(
            employee_id=employee_id, revoked_at__isnull=True,
        ).order_by('pk')
        for session in sessions:
            _revoke(session)
