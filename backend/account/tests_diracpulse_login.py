from datetime import timedelta
from io import BytesIO
from unittest.mock import patch

from PIL import Image
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.test import RequestFactory
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from account.diracpulse_sessions import DiracPulseRefreshToken, start_session
from account.employee_views import _diracpulse_response
from account.employee_models import (
    AttendancePunch, EmployeeProfile, OfficeLocation,
)


User = get_user_model()
LOGIN = '/api/employee/login/'
REFRESH = '/api/employee/session/native/refresh/'
LOGOUT = '/api/employee/session/native/logout/'


def refresh_body(tokens):
    return {field: tokens[field] for field in ('refresh', 'rotation_key')}


@override_settings(
    PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'],
)
class DiracPulseLoginTests(TestCase):
    def setUp(self):
        self.account = User.objects.create_user(
            username='employee-login', email='employee@example.com',
            phoneno='9000000123', password=' password ',
        )
        self.employee = EmployeeProfile.objects.create(
            user=self.account, employee_id='DI10001', phone='+919000000123', status='active',
        )

    def issue_session(self, web=False):
        # Model a session that already existed before OTP sign-in was retired.
        request = RequestFactory().post('/', secure=True)
        response = _diracpulse_response(request, start_session(self.account), web=web)
        self.client.cookies.update(response.cookies)
        return response

    def test_retired_account_password_reset_route_stays_disabled(self):
        client = APIClient(enforce_csrf_checks=True)
        response = client.put(f'/api/setotpaspswd/{self.account.username}/')
        self.assertEqual(response.status_code, 410)
        self.assertEqual(response.json()['code'], 'otp_disabled')
        self.assertFalse(response.cookies)

    def test_removed_otp_routes_are_unavailable(self):
        for url in ('/api/otp/request/', '/api/otp/verify/', '/sendotp/'):
            with self.subTest(url=url):
                self.assertEqual(self.client.post(url).status_code, 404)

    def test_native_login_cannot_authenticate_an_employee_by_phone(self):
        response = self.client.post(LOGIN + '?client=diracpulse-native')
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data, {'code': 'mobile_sign_in_unavailable'})

    def test_website_password_login_keeps_its_existing_response_and_cookies(self):
        self.account.set_password('website-password')
        self.account.save(update_fields=['password'])
        response = self.client.post(LOGIN, {
            'login_id': 'DI10001', 'password': 'website-password',
        }, content_type='application/json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data['success'])
        self.assertEqual(set(response.cookies), {'access_token', 'refresh_token'})
        self.assertFalse(self.employee.diracpulse_sessions.exists())

    def test_legacy_app_refresh_requires_current_session(self):
        old = RefreshToken.for_user(self.account)
        old['diracpulse'] = True
        self.assertEqual(self.client.post('/api/token/refresh/', {'refresh': str(old)}, format='json').status_code, 401)

    def test_rotation_rolls_expiry_blacklists_and_recovers_lost_response(self):
        tokens = self.issue_session().data
        original = DiracPulseRefreshToken(tokens['refresh'])
        access = AccessToken(tokens['access'])
        self.assertEqual(access['exp'] - original['iat'], 30 * 60)
        self.assertEqual(original['exp'] - original['iat'], 60 * 86400)
        later = timezone.now() + timedelta(days=2)
        with patch('rest_framework_simplejwt.tokens.aware_utcnow', return_value=later):
            rotated = self.client.post(REFRESH, refresh_body(tokens), format='json')
            self.assertEqual(rotated.status_code, 200, rotated.data)
        successor = DiracPulseRefreshToken(rotated.json()['refresh'])
        self.assertGreater(successor['exp'], original['exp'])
        self.assertEqual(successor['exp'] - successor['iat'], 60 * 86400)
        self.assertEqual(OutstandingToken.objects.get(jti=successor['jti']).token, str(successor))
        with self.assertRaises(TokenError):
            DiracPulseRefreshToken(tokens['refresh'])
        recovered = self.client.post(REFRESH, refresh_body(tokens), format='json')
        self.assertEqual(recovered.json()['refresh'], rotated.json()['refresh'])
        self.assertEqual(self.client.post(REFRESH, {'refresh': tokens['refresh']}, format='json').status_code, 401)
        self.assertEqual(self.client.post(REFRESH, refresh_body(rotated.json()), format='json').status_code, 200)
        self.assertEqual(self.client.post(REFRESH, refresh_body(tokens), format='json').status_code, 401)

    def test_expired_invalid_and_externally_blacklisted_tokens_are_rejected(self):
        tokens = self.issue_session().data
        token = DiracPulseRefreshToken(tokens['refresh'])
        token.set_exp(from_time=timezone.now() - timedelta(days=61))
        expired = {**refresh_body(tokens), 'refresh': str(token)}
        self.assertEqual(self.client.post(REFRESH, expired, format='json').status_code, 401)
        self.assertEqual(self.client.post(REFRESH, {'refresh': 'bad', 'rotation_key': '0' * 64}, format='json').status_code, 401)
        token.blacklist()
        self.assertTrue(BlacklistedToken.objects.filter(token__jti=token['jti']).exists())
        self.assertEqual(self.client.post(REFRESH, refresh_body(tokens), format='json').status_code, 401)

    def assert_session_invalid(self, tokens):
        response = self.client.post(REFRESH, refresh_body(tokens), format='json')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()['code'], 'session_invalid')
        self.assertEqual(self.client.get(
            '/api/attendance/today/', HTTP_AUTHORIZATION=f"Bearer {tokens['access']}",
        ).status_code, 401)

    def test_logout_revokes_refresh_and_access_and_allows_login_again(self):
        tokens = self.issue_session().data
        self.assertEqual(self.client.post(LOGOUT, refresh_body(tokens), format='json').status_code, 204)
        self.assert_session_invalid(tokens)
        self.assertEqual(self.issue_session().status_code, 200)

    def test_admin_revocation_rejects_tokens_from_all_employee_devices(self):
        devices = [self.issue_session().data, self.issue_session().data]
        admin = User.objects.create_superuser('admin', 'admin@example.com', '9000000124', 'admin-pass')
        url = f'/api/employees/{self.employee.pk}/revoke-mobile-sessions/'
        employee_auth = {'HTTP_AUTHORIZATION': f"Bearer {devices[0]['access']}"}
        self.assertEqual(self.client.post(url, **employee_auth).status_code, 403)
        admin_client = APIClient()
        admin_client.force_authenticate(admin)
        self.assertEqual(admin_client.post(url).status_code, 204)
        for tokens in devices:
            self.assert_session_invalid(tokens)

    def test_inactive_employee_and_password_change_invalidate_existing_tokens(self):
        tokens = self.issue_session().data
        self.employee.status = 'inactive'
        self.employee.save(update_fields=['status'])
        self.assert_session_invalid(tokens)
        self.employee.status = 'active'
        self.employee.save(update_fields=['status'])
        self.account.set_password('new password')
        self.account.save(update_fields=['password'])
        self.assert_session_invalid(tokens)
        self.assertEqual(self.issue_session().status_code, 200)

    def test_registering_a_different_number_revokes_the_session(self):
        tokens = self.issue_session().data
        self.employee.phone = '9000000123'
        self.employee.save(update_fields=['phone'])
        self.assertEqual(self.client.post(REFRESH, refresh_body(tokens), format='json').status_code, 200)
        self.employee.phone = '9000000999'
        self.employee.save(update_fields=['phone'])
        self.employee.phone = '9000000123'
        self.employee.save(update_fields=['phone'])
        self.assert_session_invalid(tokens)

    def test_web_refresh_rejects_unapproved_origin(self):
        self.issue_session(web=True)
        response = self.client.post(
            '/api/employee/session/refresh/', secure=True, HTTP_ORIGIN='https://other.example',
        )
        self.assertEqual(response.status_code, 403)

    def test_web_cookie_refresh_and_logout(self):
        web = {'secure': True, 'HTTP_ORIGIN': 'https://testserver'}
        signed_in = self.issue_session(web=True)
        self.assertEqual(signed_in.status_code, 200)
        self.assertEqual(set(signed_in.data), {'access', 'access_expires_in', 'session_id'})
        cookie = signed_in.cookies['diracpulse_refresh']
        self.assertTrue(cookie['secure'])
        self.assertTrue(cookie['httponly'])
        self.assertEqual(cookie['samesite'], 'Lax')
        self.assertEqual(cookie['path'], '/api/employee/session/')
        self.assertGreaterEqual(int(cookie['max-age']), 60 * 86400 - 1)
        refresh_url = '/api/employee/session/refresh/'
        refreshed = self.client.post(refresh_url, **web)
        self.assertEqual(refreshed.status_code, 200)
        revoked_token = refreshed.cookies['diracpulse_refresh'].value
        logout = self.client.post('/api/employee/session/logout/', **web)
        self.assertEqual(logout.status_code, 204)
        self.assertEqual(self.client.post(refresh_url, **web).status_code, 401)
        self.client.cookies['diracpulse_refresh'] = revoked_token
        self.assertEqual(self.client.post(refresh_url, **web).status_code, 401)
        self.assertEqual(self.issue_session(web=True).status_code, 200)

    def test_punch_restore_active_session_and_check_out_with_refreshed_jwt(self):
        self.assertEqual(self.client.get('/api/attendance/today/').status_code, 401)
        tokens = self.issue_session().data
        employee_client = APIClient()
        employee_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        profile = employee_client.get('/api/employee-profile/')
        self.assertEqual(profile.json()['employee_id'], self.employee.employee_id)
        OfficeLocation.objects.create(latitude=12.9716, longitude=77.5946, radius_meters=100)
        picture = BytesIO()
        Image.new('RGB', (8, 8)).save(picture, 'JPEG')

        server_time = employee_client.get('/api/server-time/').json()['timestamp_ms']

        def punch(client, action, **extra):
            return client.post(f'/api/attendance/{action}/', {
                'latitude': 12.9716, 'longitude': 77.5946, 'accuracy': 8,
                'work_mode': 'on_site', 'location_capture_timestamp': server_time,
                'idempotent_submission': '1',
                'selfie': SimpleUploadedFile('selfie.jpg', picture.getvalue(), content_type='image/jpeg'),
                **extra,
            }, format='multipart')

        checked_in = punch(employee_client, 'check-in')
        self.assertEqual(checked_in.status_code, 201, checked_in.data)
        restarted = APIClient()
        refreshed = restarted.post(REFRESH, refresh_body(tokens), format='json')
        self.assertEqual(refreshed.status_code, 200, refreshed.data)
        restarted.credentials(HTTP_AUTHORIZATION=f"Bearer {refreshed.data['access']}")
        replayed = punch(restarted, 'check-in')
        self.assertEqual(replayed.status_code, 201, replayed.data)
        self.assertEqual(replayed.data['punch']['id'], checked_in.data['punch']['id'])
        active = restarted.get('/api/attendance/today/').json()['active_record']
        check_in_id = active['check_in']['id']
        self.assertEqual(active['status'], 'checked_in')
        checked_out = punch(restarted, 'check-out', check_in_id=check_in_id)
        self.assertEqual(checked_out.status_code, 201, checked_out.data)
        replayed = punch(restarted, 'check-out', check_in_id=check_in_id)
        self.assertEqual(replayed.data['punch']['id'], checked_out.data['punch']['id'])
        self.assertEqual(AttendancePunch.objects.filter(employee=self.employee).count(), 2)
        history = restarted.get('/api/attendance/history/').json()['results']['results']
        self.assertEqual(history[0]['status'], 'present')
        self.assertIsNotNone(history[0]['check_out'])
        for item in ('check_in', 'check_out'):
            selfie = restarted.get(f"/api/attendance/punches/{history[0][item]['id']}/selfie/")
            self.assertEqual(selfie.status_code, 200)
            self.assertEqual(selfie['Content-Type'], 'image/jpeg')
