import json
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from ipaddress import ip_network
from threading import Barrier
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from django.contrib.auth import get_user_model
from django.db import close_old_connections, connections
from django.test import SimpleTestCase, TestCase, TransactionTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from account import msg91_service
from account.employee_models import DiracPulseOTPChallenge, DiracPulseSession, EmployeeProfile

User = get_user_model()
PHONE = '+919000000123'
OTP = '0427'
REQUEST = '/api/employee/session/otp/request/'
VERIFY = '/api/employee/session/otp/verify/'
RESEND = '/api/employee/session/otp/resend/'
LEGACY_REQUEST = '/api/employee/login/request/'
LEGACY_VERIFY = '/api/employee/otp/verify/'
LEGACY_RESEND = '/api/employee/otp/resend/'


def make_employee(username='employee', phone=PHONE, status='active'):
    user = User.objects.create_user(
        username=username, email=f'{username}@example.com',
        phoneno='9000000123' if username == 'employee' else '9000000124',
        password='employee-password',
    )
    return EmployeeProfile.objects.create(user=user, employee_id=username, phone=phone, status=status)


def send(client, **kwargs):
    return client.post(REQUEST, {'phone_number': PHONE}, format='json', **kwargs)


def verification(challenge, **updates):
    return {'phone_number': PHONE, 'challenge_id': challenge, 'otp': OTP, **updates}


@override_settings(
    DEBUG=True, MSG91_OTP_LENGTH=4, MSG91_OTP_EXPIRY=5,
    OTP_MAX_ATTEMPTS=3, OTP_MAX_RESENDS=2, OTP_PHONE_REQUESTS_PER_HOUR=5,
    PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'],
)
class EmployeeOTPTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.employee = make_employee(phone='+91 90000-00123')
        for method, result in [('send', 'provider-request'), ('verify', None), ('resend', None)]:
            patcher = patch.object(msg91_service, f'{method}_otp', return_value=result)
            setattr(self, method, patcher.start())
            self.addCleanup(patcher.stop)

    def test_normalized_request_then_verification_grants_attendance_access(self):
        self.assertEqual(self.client.get('/api/attendance/today/').status_code, 401)
        response = self.client.post(REQUEST, {'phone_number': '9000000123'}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.send.assert_called_once_with(PHONE)
        self.assertEqual(set(response.data), {
            'challenge_id', 'expires_in', 'resend_after', 'resends_remaining',
        })
        challenge = DiracPulseOTPChallenge.objects.get()
        self.assertEqual(challenge.provider_request_id, 'provider-request')
        self.assertEqual(challenge.expires_at - challenge.created_at, timedelta(minutes=5))
        self.assertFalse(DiracPulseSession.objects.exists())

        body = verification(response.data['challenge_id'])
        result = self.client.post(VERIFY, body, format='json')
        self.assertEqual(result.status_code, 200, result.data)
        self.verify.assert_called_once_with(PHONE, OTP)
        self.assertEqual(result.data['employee']['employee_id'], self.employee.employee_id)
        self.assertIn('rotation_key', result.data)
        self.assertEqual(result['Cache-Control'], 'no-store')
        challenge.refresh_from_db()
        self.assertTrue(challenge.consumed)
        self.assertIsNotNone(challenge.verified_at)
        session = DiracPulseSession.objects.get()
        self.assertAlmostEqual((session.expires_at - timezone.now()).total_seconds(), 60 * 86400, delta=2)
        access = {'HTTP_AUTHORIZATION': 'Bearer ' + result.data['access']}
        self.assertEqual(self.client.get('/api/attendance/today/', **access).status_code, 200)
        refreshed = self.client.post('/api/employee/session/native/refresh/', {
            'refresh': result.data['refresh'], 'rotation_key': result.data['rotation_key'],
        }, format='json')
        self.assertEqual(refreshed.status_code, 200, refreshed.data)

        replay = self.client.post(VERIFY, body, format='json')
        self.assertEqual((replay.status_code, replay.data['code']), (409, 'otp_used'))
        self.assertEqual(self.verify.call_count, 1)
        self.assertEqual(DiracPulseSession.objects.count(), 1)

    def test_invalid_and_unavailable_numbers_and_admin_are_rejected_by_backend(self):
        for number, code in [('0123456789', 'invalid_phone'), ('9999999999', 'employee_unavailable')]:
            response = self.client.post(REQUEST, {'phone_number': number}, format='json')
            self.assertEqual(response.data['code'], code)
        self.employee.status = 'inactive'
        self.employee.save(update_fields=['status'])
        inactive = send(self.client)
        self.employee.status = 'active'
        self.employee.save(update_fields=['status'])
        self.employee.user.is_active = False
        self.employee.user.save(update_fields=['is_active'])
        self.assertEqual(send(self.client).data, inactive.data)
        self.employee.user.is_active = True
        self.employee.user.is_staff = True
        self.employee.user.save(update_fields=['is_active', 'is_staff'])
        self.assertEqual(send(self.client).data, inactive.data)
        self.assertEqual(inactive.data['code'], 'employee_unavailable')
        self.send.assert_not_called()

    def test_duplicate_normalized_employee_number_is_rejected(self):
        make_employee('duplicate', '9000000123', status='inactive')
        self.assertEqual(send(self.client).data['code'], 'employee_unavailable')
        self.send.assert_not_called()

    def test_expired_challenge_never_calls_provider(self):
        challenge = send(self.client).data['challenge_id']
        DiracPulseOTPChallenge.objects.update(expires_at=timezone.now())
        response = self.client.post(VERIFY, verification(challenge), format='json')
        self.assertEqual(response.data['code'], 'otp_expired')
        self.verify.assert_not_called()

    def test_six_digits_are_rejected_and_wrong_codes_exhaust_attempts(self):
        challenge = send(self.client).data['challenge_id']
        for code in ('123', '123456', '12a4'):
            invalid_format = self.client.post(VERIFY, verification(challenge, otp=code), format='json')
            self.assertEqual(invalid_format.data['code'], 'invalid_otp')
        self.verify.assert_not_called()

        self.verify.side_effect = msg91_service.MSG91Error('invalid')
        for code in ('invalid_otp', 'invalid_otp', 'otp_attempts_exhausted', 'otp_attempts_exhausted'):
            result = self.client.post(VERIFY, verification(challenge), format='json')
            self.assertEqual(result.data['code'], code)
        self.assertEqual(self.verify.call_count, 3)
        self.assertEqual(DiracPulseOTPChallenge.objects.get().attempts, 3)

    def test_resend_rotates_id_without_resetting_expiry_or_attempts(self):
        challenge = send(self.client).data['challenge_id']
        body = {'phone_number': PHONE, 'challenge_id': challenge}
        cooldown = self.client.post(RESEND, body, format='json')
        self.assertEqual(cooldown.data['code'], 'otp_cooldown')
        self.assertGreater(int(cooldown['Retry-After']), 0)
        self.resend.assert_not_called()
        previous = DiracPulseOTPChallenge.objects.get()
        DiracPulseOTPChallenge.objects.update(resend_at=timezone.now(), attempts=1)
        result = self.client.post(RESEND, body, format='json')
        self.assertEqual(result.status_code, 200, result.data)
        self.assertNotEqual(result.data['challenge_id'], challenge)
        self.assertEqual(result.data['resends_remaining'], 1)
        updated = DiracPulseOTPChallenge.objects.get()
        self.assertEqual(updated.expires_at, previous.expires_at)
        self.assertEqual(updated.attempts, 1)
        self.resend.assert_called_once_with(PHONE)

        rejected = self.client.post(VERIFY, verification(challenge), format='json')
        self.assertEqual(rejected.data['code'], 'otp_expired')
        self.verify.assert_not_called()
        body['challenge_id'] = result.data['challenge_id']
        DiracPulseOTPChallenge.objects.update(resend_at=timezone.now(), resends=2)
        limit = self.client.post(RESEND, body, format='json')
        self.assertEqual(limit.data['code'], 'otp_resends_exhausted')

    def test_mobile_request_limit_counts_both_send_and_resend_across_ip_addresses(self):
        response = send(self.client)
        DiracPulseOTPChallenge.objects.update(resend_at=timezone.now())
        self.assertEqual(self.client.post(RESEND, {
            'phone_number': PHONE, 'challenge_id': response.data['challenge_id'],
        }, format='json').status_code, 200)

        for offset in range(2, 6):
            DiracPulseOTPChallenge.objects.update(resend_at=timezone.now())
            result = send(self.client, REMOTE_ADDR=f'192.0.2.{offset}')
            self.assertEqual(result.status_code, 200 if offset < 5 else 429, result.data)
        self.assertEqual(self.send.call_count, 4)
        self.assertEqual(self.resend.call_count, 1)

    @override_settings(OTP_IP_REQUESTS_PER_HOUR=1)
    def test_ip_limit_ignores_untrusted_forwarded_headers(self):
        send(self.client)
        blocked = send(self.client, HTTP_X_FORWARDED_FOR='192.0.2.99')
        self.assertEqual(blocked.status_code, 429)
        self.assertEqual(blocked.data['code'], 'throttled')

    @override_settings(
        OTP_IP_REQUESTS_PER_HOUR=1,
        OTP_TRUSTED_PROXY_NETWORKS=(ip_network('10.0.0.0/24'),),
    )
    def test_trusted_proxy_uses_rightmost_untrusted_ip(self):
        peer = {'REMOTE_ADDR': '10.0.0.2'}
        send(self.client, HTTP_X_FORWARDED_FOR='192.0.2.1, 10.0.0.3', **peer)
        spoofed = send(self.client, HTTP_X_FORWARDED_FOR='192.0.2.99, 192.0.2.1, 10.0.0.3', **peer)
        self.assertEqual(spoofed.data['code'], 'throttled')
        separate = send(self.client, HTTP_X_FORWARDED_FOR='192.0.2.2, 10.0.0.3', **peer)
        self.assertEqual(separate.data['code'], 'otp_cooldown')

    def test_provider_timeout_keeps_cooldown_and_prevents_authentication(self):
        self.send.side_effect = msg91_service.MSG91Error('timeout')
        with self.assertLogs('account.otp.lifecycle', level='WARNING'):
            response = send(self.client)
        self.assertEqual((response.status_code, response.data['code']), (504, 'sms_unavailable'))
        challenge = DiracPulseOTPChallenge.objects.get()
        self.assertIsNone(challenge.sent_at)
        self.assertEqual(send(self.client).data['code'], 'otp_cooldown')
        self.assertEqual(self.client.post(
            VERIFY, verification(str(challenge.challenge_id)), format='json',
        ).data['code'], 'otp_expired')
        self.verify.assert_not_called()

    def test_invalid_msg91_credentials_are_reported_without_provider_details(self):
        self.send.side_effect = msg91_service.MSG91Error('credentials')
        with self.assertLogs('account.otp.lifecycle', level='WARNING') as logs:
            response = send(self.client)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.data['code'], 'sms_unavailable')
        self.assertNotIn('credentials', str(response.data))
        self.assertIn('failed (credentials)', logs.output[0])
        self.assertIsNone(DiracPulseOTPChallenge.objects.get().sent_at)

    def test_unexpected_errors_return_sanitized_json(self):
        self.send.side_effect = RuntimeError('sensitive provider detail')
        with self.assertLogs('account.otp.views', level='ERROR') as logs:
            response = send(self.client)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.data['code'], 'internal_error')
        self.assertNotIn('sensitive provider detail', str(response.data))
        self.assertNotIn('sensitive provider detail', str(logs.output))

    def test_indeterminate_verification_expires_challenge_and_issues_no_session(self):
        challenge_id = send(self.client).data['challenge_id']
        self.verify.side_effect = msg91_service.MSG91Error('unavailable')
        with self.assertLogs('account.otp.lifecycle', level='WARNING'):
            response = self.client.post(VERIFY, verification(challenge_id), format='json')
        self.assertEqual(response.status_code, 503)
        self.assertEqual(self.client.post(
            VERIFY, verification(challenge_id), format='json',
        ).data['code'], 'otp_expired')
        self.assertFalse(DiracPulseSession.objects.exists())

    def test_account_is_revalidated_after_provider_accepts_otp(self):
        challenge_id = send(self.client).data['challenge_id']

        def deactivate(*args):
            EmployeeProfile.objects.filter(pk=self.employee.pk).update(status='inactive')

        self.verify.side_effect = deactivate
        response = self.client.post(VERIFY, verification(challenge_id), format='json')
        self.assertEqual(response.data['code'], 'employee_unavailable')
        self.assertFalse(DiracPulseSession.objects.exists())

    def test_legacy_requires_password_and_rejects_app_challenge(self):
        invalid = self.client.post(LEGACY_REQUEST, {
            'login_id': self.employee.employee_id, 'password': 'wrong',
        }, format='json')
        self.assertEqual(invalid.data['code'], 'employee_unavailable')
        request = send(self.client)
        legacy_body = {
            'employee_id': self.employee.employee_id, 'challenge_id': request.data['challenge_id'],
            'otp_code': OTP,
        }
        self.assertEqual(self.client.post(LEGACY_VERIFY, legacy_body, format='json').data['code'], 'otp_expired')
        self.verify.assert_not_called()
        DiracPulseOTPChallenge.objects.update(resend_at=timezone.now())

        valid = self.client.post(LEGACY_REQUEST, {
            'login_id': self.employee.employee_id, 'password': 'employee-password',
        }, format='json')
        self.assertEqual(valid.status_code, 200, valid.data)
        legacy_body['challenge_id'] = valid.data['challenge_id']
        DiracPulseOTPChallenge.objects.update(resend_at=timezone.now())
        resent = self.client.post(LEGACY_RESEND, legacy_body, format='json')
        self.assertEqual(resent.status_code, 200, resent.data)
        legacy_body['challenge_id'] = resent.data['challenge_id']
        verified = self.client.post(LEGACY_VERIFY, legacy_body, format='json')
        self.assertEqual(verified.status_code, 200, verified.data)
        self.assertTrue(verified.data['access'])
        self.assertTrue(verified.cookies['refresh_token']['httponly'])

    def test_legacy_challenge_fails_after_password_change(self):
        initial = self.client.post(LEGACY_REQUEST, {
            'login_id': self.employee.employee_id, 'password': 'employee-password',
        }, format='json')
        user = self.employee.user
        user.set_password('replacement')
        user.save(update_fields=['password'])
        response = self.client.post(LEGACY_VERIFY, {
            'employee_id': self.employee.employee_id,
            'challenge_id': initial.data['challenge_id'], 'otp_code': OTP,
        }, format='json')
        self.assertEqual(response.data['code'], 'employee_unavailable')
        self.verify.assert_not_called()

    def test_web_requires_origin_and_only_returns_refresh_in_secure_cookie(self):
        web_url = '?client=diracpulse-web'
        denied = self.client.post(REQUEST + web_url, {'phone_number': PHONE}, secure=True)
        self.assertEqual(denied.status_code, 403)
        self.send.assert_not_called()
        web = {'secure': True, 'HTTP_ORIGIN': 'https://testserver'}
        requested = self.client.post(REQUEST + web_url, {'phone_number': PHONE}, format='json', **web)
        body = verification(requested.data['challenge_id'])
        result = self.client.post(VERIFY + web_url, body, format='json', **web)
        self.assertEqual(result.status_code, 200, result.data)
        self.assertNotIn('refresh', result.data)
        self.assertNotIn('rotation_key', result.data)
        self.assertTrue(result.cookies['diracpulse_refresh']['httponly'])
        self.assertTrue(result.cookies['diracpulse_refresh']['secure'])

    @override_settings(DEBUG=False)
    def test_production_requires_https_for_native_and_legacy(self):
        for route in (REQUEST, LEGACY_REQUEST):
            response = self.client.post(route, {'phone_number': PHONE}, format='json')
            self.assertEqual(response.status_code, 403)
            self.assertEqual(response.data['code'], 'https_required')
        self.send.assert_not_called()

    @override_settings(
        ALLOWED_HOSTS=['192.0.2.10'],
        DIRACPULSE_LOCAL_WEB_ORIGINS=('http://192.0.2.10:8081',),
    )
    def test_lan_expo_origin_can_request_otp_from_matching_host_in_development(self):
        response = send(
            self.client, HTTP_HOST='192.0.2.10:8000',
            HTTP_ORIGIN='http://192.0.2.10:8081', QUERY_STRING='client=diracpulse-web',
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.send.assert_called_once_with(PHONE)


@override_settings(
    DEBUG=True, MSG91_OTP_LENGTH=4,
    PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'],
)
class ConcurrentOTPTests(TransactionTestCase):
    @patch.object(msg91_service, 'verify_otp')
    @patch.object(msg91_service, 'send_otp', return_value='provider-request')
    def test_only_one_request_consumes_challenge(self, _send, verify):
        make_employee()
        challenge = send(APIClient()).data['challenge_id']
        barrier = Barrier(2)

        def submit():
            close_old_connections()
            try:
                barrier.wait(timeout=5)
                return APIClient().post(VERIFY, verification(challenge), format='json').status_code
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as pool:
            first = pool.submit(submit)
            second = pool.submit(submit)
            self.assertEqual(sorted([first.result(timeout=10), second.result(timeout=10)]), [200, 409])
        verify.assert_called_once_with(PHONE, OTP)
        self.assertEqual(DiracPulseSession.objects.count(), 1)


@override_settings(
    MSG91_AUTH_KEY='test-key', MSG91_TEMPLATE_ID='test-template',
    MSG91_OTP_LENGTH=4, MSG91_OTP_EXPIRY=5, DIRACPULSE_DEV_OTP_MODE=False,
)
class MSG91ServiceTests(SimpleTestCase):
    def setUp(self):
        connection_patch = patch('account.msg91_service.http.client.HTTPSConnection')
        self.connect = connection_patch.start()
        self.addCleanup(connection_patch.stop)
        self.http = self.connect.return_value
        self.response = self.http.getresponse.return_value

    def provider_response(self, status, **payload):
        self.response.status = status
        self.response.read.return_value = json.dumps(payload).encode()

    def test_send_requests_provider_generated_four_digit_sms(self):
        self.provider_response(200, type='success', request_id='ref')
        self.assertEqual(msg91_service.send_otp(PHONE), 'ref')
        self.connect.assert_called_once_with('control.msg91.com', timeout=4)
        (method, url), kwargs = self.http.request.call_args
        params = parse_qs(urlsplit(url).query)
        self.assertEqual(method, 'POST')
        self.assertEqual(params['otp_length'], ['4'])
        self.assertEqual(params['otp_expiry'], ['5'])
        self.assertEqual(params['mobile'], ['919000000123'])
        self.assertNotIn('otp', params)
        self.assertEqual(kwargs['headers']['authkey'], 'test-key')

    @override_settings(MSG91_OTP_LENGTH=6)
    def test_provider_rejects_non_four_digit_configuration(self):
        with self.assertRaisesRegex(msg91_service.MSG91Error, '^configuration$'):
            msg91_service.send_otp(PHONE)
        self.connect.assert_not_called()

    def test_verify_checks_provider_error_body_and_http_status(self):
        for status, message, code in [
            (200, 'OTP not match', 'invalid'), (200, 'OTP expired', 'expired'),
            (401, 'Invalid authkey', 'credentials'), (503, 'unavailable', 'unavailable'),
        ]:
            self.provider_response(status, type='error', message=message)
            with self.assertRaisesRegex(msg91_service.MSG91Error, '^' + code + '$'):
                msg91_service.verify_otp(PHONE, OTP)

    def test_verify_requires_affirmative_provider_verification(self):
        self.provider_response(200, type='success', message='OTP verified success')
        msg91_service.verify_otp(PHONE, OTP)
        (_, url), kwargs = self.http.request.call_args
        self.assertEqual(kwargs['headers']['authkey'], 'test-key')
        self.assertNotIn('authkey', parse_qs(urlsplit(url).query))
        self.provider_response(200, type='success', message='OTP already verified')
        with self.assertRaisesRegex(msg91_service.MSG91Error, '^unavailable$'):
            msg91_service.verify_otp(PHONE, OTP)

    def test_resend_uses_text_and_honors_provider_limit(self):
        self.provider_response(200, type='error', message='Max Retry Attempted')
        with self.assertRaisesRegex(msg91_service.MSG91Error, 'resends_exhausted'):
            msg91_service.resend_otp(PHONE)
        (method, url), kwargs = self.http.request.call_args
        self.assertEqual(method, 'GET')
        self.assertEqual(urlsplit(url).path, '/api/v5/otp/retry')
        self.assertEqual(parse_qs(urlsplit(url).query)['retrytype'], ['text'])
        self.assertEqual(parse_qs(urlsplit(url).query)['authkey'], ['test-key'])
        self.assertNotIn('authkey', kwargs['headers'])

    def test_timeout_discards_sensitive_transport_details(self):
        self.http.request.side_effect = TimeoutError('secret request URL')
        with self.assertRaisesRegex(msg91_service.MSG91Error, '^timeout$'):
            msg91_service.verify_otp(PHONE, OTP)
        self.http.close.assert_called_once()

    def test_template_and_credit_failures(self):
        for message, code in [('invalid template ID', 'template'), ('insufficient credits', 'credits')]:
            self.provider_response(200, type='error', message=message)
            with self.assertRaisesRegex(msg91_service.MSG91Error, '^' + code + '$'):
                msg91_service.send_otp(PHONE)

    @override_settings(DIRACPULSE_DEV_OTP_MODE=True)
    def test_legacy_development_flag_does_not_block_real_provider(self):
        self.provider_response(200, type='success', request_id='ref')
        self.assertEqual(msg91_service.send_otp(PHONE), 'ref')

    @override_settings(MSG91_AUTH_KEY='')
    def test_missing_key_stops_before_network_and_logs_only_availability(self):
        with self.assertLogs('account.otp.msg91', level='INFO') as logs:
            with self.assertRaisesRegex(msg91_service.MSG91Error, '^configuration$'):
                msg91_service.send_otp(PHONE)
        self.assertIn('auth_key_present=False', logs.output[0])
        self.assertNotIn(PHONE, str(logs.output))
        self.connect.assert_not_called()
