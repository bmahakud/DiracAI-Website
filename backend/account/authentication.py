# account/authentication.py
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

from account.diracpulse_sessions import validate_access


class DiracPulseJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if validated_token.get('diracpulse'):
            try:
                validate_access(validated_token, user)
            except TokenError as error:
                raise InvalidToken(str(error)) from error
        return user

class CookieJWTAuthentication(DiracPulseJWTAuthentication):
    def authenticate(self, request):
        # If client explicitly provided an Authorization header, respect it and do not overwrite!
        if request.META.get('HTTP_AUTHORIZATION'):
            return None
        token = (
            request.COOKIES.get('admin_access_token')
            or request.COOKIES.get('employee_access_token')
            or request.COOKIES.get('access_token')
        )
        if not token:
            return None
        request.META['HTTP_AUTHORIZATION'] = f'Bearer {token}'
        return super().authenticate(request)

    def authenticate_header(self, request):
        return None


class QuietJWTAuthentication(DiracPulseJWTAuthentication):
    def authenticate(self, request):
        auth = request.META.get("HTTP_AUTHORIZATION")
        if isinstance(auth, str) and auth.startswith("JWT "):
            request.META["HTTP_AUTHORIZATION"] = f"Bearer {auth[4:].strip()}"
        return super().authenticate(request)

    def authenticate_header(self, request):
        return None
