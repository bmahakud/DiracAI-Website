"""DiracPulse and legacy password-plus-SMS employee authentication endpoints."""

import logging
from ipaddress import ip_address

from django.conf import settings
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.http import Http404
from django.utils.decorators import method_decorator
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from rest_framework import serializers
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from account import diracpulse_otp as otp
from account.diracpulse_sessions import start_session
from account.employee_models import EmployeeProfile
from account.employee_serializers import EmployeeLoginSerializer, EmployeeProfileSerializer
from account.employee_views import (
    _check_diracpulse_origin, _diracpulse_response, _employee_password_response,
)

logger = logging.getLogger('account.otp.views')


class OTPPhoneSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=32)


class OTPChallengeSerializer(OTPPhoneSerializer):
    challenge_id = serializers.UUIDField()


class OTPVerifySerializer(OTPChallengeSerializer):
    def get_fields(self):
        return {**super().get_fields(), 'otp': _otp_field()}


class LegacyOTPChallengeSerializer(serializers.Serializer):
    employee_id = serializers.CharField(max_length=50)
    challenge_id = serializers.UUIDField()


class LegacyOTPVerifySerializer(LegacyOTPChallengeSerializer):
    def get_fields(self):
        return {**super().get_fields(), 'otp_code': _otp_field()}


def _otp_field():
    return serializers.RegexField(
        regex=r'\A[0-9]{4}\Z',
        max_length=4, trim_whitespace=False, write_only=True,
    )


def _client_ip(request):
    try:
        peer = _canonical_ip(request.META.get('REMOTE_ADDR', ''))
    except ValueError:
        return 'unknown'
    networks = settings.OTP_TRUSTED_PROXY_NETWORKS
    if any(peer in network for network in networks):
        # Walk back from the trusted peer to the first untrusted address.
        forwarded = request.META.get('HTTP_X_FORWARDED_FOR', '')
        if forwarded and len(forwarded) <= 2048:
            try:
                for value in reversed(forwarded.split(',')):
                    address = _canonical_ip(value.strip())
                    if not any(address in network for network in networks):
                        return str(address)
            except ValueError:
                pass
    return str(peer)


def _canonical_ip(value):
    address = ip_address(value)
    return getattr(address, 'ipv4_mapped', None) or address


def _error_response(error):
    payload = {'code': error.code, 'detail': error.detail}
    headers = {'Cache-Control': 'no-store'}
    if error.retry_after is not None:
        payload['retry_after'] = error.retry_after
        headers['Retry-After'] = str(error.retry_after)
    return Response(payload, status=error.status, headers=headers)


@method_decorator(sensitive_post_parameters(), name='dispatch')
class EmployeeOTPView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    operation = None
    legacy = False

    def handle_exception(self, error):
        if isinstance(error, (APIException, Http404, PermissionDenied)):
            return super().handle_exception(error)
        # Unexpected errors may have embedded credentials or request data.
        logger.error('Employee OTP %s failed (%s)', self.operation, type(error).__name__)
        response = _error_response(otp.OTPError(
            'internal_error', 'Unable to complete OTP authentication.', 500,
        ))
        response.exception = True
        return response

    @sensitive_variables()
    def post(self, request):
        logger.info('OTP request received operation=%s legacy=%s', self.operation, self.legacy)
        client = 'legacy' if self.legacy else request.query_params.get('client', 'diracpulse-native')
        if client not in ('legacy', 'diracpulse-native', 'diracpulse-web') or (
            client == 'legacy' and not self.legacy
        ):
            return _error_response(otp.OTPError('invalid_client', 'Unsupported sign-in client.'))
        if client == 'diracpulse-web':
            _check_diracpulse_origin(request)
        if not settings.DEBUG and not request.is_secure():
            return _error_response(otp.OTPError('https_required', 'HTTPS is required.', 403))

        try:
            if self.operation == 'verify':
                otp.throttle('ip-verify', _client_ip(request), settings.OTP_IP_VERIFICATIONS_PER_HOUR)
            else:
                otp.throttle('ip-send', _client_ip(request), settings.OTP_IP_REQUESTS_PER_HOUR)
            data, phone = self._validated_payload(request)
        except otp.OTPError as error:
            logger.info('OTP rejected operation=%s code=%s', self.operation, error.code)
            return _error_response(error)

        with transaction.atomic():
            # Persist counters, cooldowns and invalidations after expected
            # provider failures, while rolling back on unexpected DB errors.
            try:
                if self.operation == 'verify':
                    employee = otp.verify_otp(phone, client, data['challenge_id'], data['otp'])
                    response = self._verified_response(request, client, employee)
                    transaction.on_commit(lambda: logger.info('OTP verification accepted'))
                    return response
                if self.operation == 'resend':
                    challenge, employee = otp.resend_otp(phone, client, data['challenge_id'])
                else:
                    challenge, employee = otp.request_otp(phone, client, data.get('user'))
            except otp.OTPError as error:
                logger.info('OTP rejected operation=%s code=%s', self.operation, error.code)
                return _error_response(error)

            payload = otp.challenge_payload(challenge)
            if self.legacy:
                payload.update(
                    success=True, message='OTP sent successfully', employee_id=employee.employee_id,
                    employee_name=str(employee).rsplit(' (', 1)[0],
                    phone=phone[:3] + '*' * 8 + phone[-2:], email=employee.user.email,
                    email_sent=False, sms_sent=True, otp_expires_in_minutes=settings.MSG91_OTP_EXPIRY,
                )
            transaction.on_commit(lambda: logger.info('OTP submission accepted operation=%s', self.operation))
            return Response(payload, headers={'Cache-Control': 'no-store'})

    @sensitive_variables()
    def _validated_payload(self, request):
        serializer_type = {
            'request': OTPPhoneSerializer,
            'resend': OTPChallengeSerializer,
            'verify': OTPVerifySerializer,
        }[self.operation]
        if self.legacy:
            serializer_type = {
                'request': EmployeeLoginSerializer,
                'resend': LegacyOTPChallengeSerializer,
                'verify': LegacyOTPVerifySerializer,
            }[self.operation]
        serializer = serializer_type(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except ValidationError as error:
            if self.legacy and self.operation == 'request':
                raise otp.OTPError('employee_unavailable', 'Unable to sign in with these employee details.', 403) from None
            fields = error.detail
            if 'otp' in fields or 'otp_code' in fields:
                raise otp.OTPError('invalid_otp', 'Enter the four-digit SMS code.') from None
            if 'phone_number' in fields:
                raise otp.OTPError('invalid_phone', 'Enter a valid Indian mobile number.') from None
            raise otp.OTPError('invalid_challenge', 'A valid OTP challenge is required.') from None

        data = serializer.validated_data
        if not self.legacy:
            return data, otp.normalize_phone(data['phone_number'])
        if self.operation == 'request':
            return data, otp.normalize_phone(data['employee'].phone)
        employee = EmployeeProfile.objects.filter(employee_id=data['employee_id']).only('phone').first()
        if employee is None:
            raise otp.OTPError('otp_expired', 'Request a new OTP.')
        if self.operation == 'verify':
            data['otp'] = data['otp_code']
        return data, otp.normalize_phone(employee.phone)

    def _verified_response(self, request, client, employee):
        if self.legacy:
            return _employee_password_response(request, employee.user, message='OTP verified successfully')
        tokens = start_session(employee.user)
        response = _diracpulse_response(request, tokens, web=client == 'diracpulse-web')
        response.data['employee'] = EmployeeProfileSerializer(employee, context={'request': request}).data
        return response
