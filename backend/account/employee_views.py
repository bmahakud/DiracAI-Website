from collections.abc import Mapping
from urllib.parse import urlsplit

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.tokens import RefreshToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.views import TokenRefreshView
from django.conf import settings

from account.diracpulse_sessions import revoke_session, rotate_session
from account.employee_serializers import (
    EmployeeLoginSerializer,
    EmployeeRegisterSerializer,
    EmployeeTokenSerializer,
)

class DebugForce200Mixin:
    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if not getattr(settings, "DEBUG", False):
            return response
        status_code = getattr(response, "status_code", 200)
        if status_code < 400:
            return response
        if hasattr(response, "data"):
            payload = response.data
            response.data = {
                "success": False,
                "original_status": int(status_code),
                "error": payload,
            }
        response.status_code = status.HTTP_200_OK
        return response


_DIRACPULSE_COOKIE = 'diracpulse_refresh'
_DIRACPULSE_COOKIE_PATH = '/api/employee/session/'


def _check_diracpulse_origin(request):
    origin = request.headers.get('Origin')
    own_origin = request.build_absolute_uri('/').rstrip('/')
    development_origins = (
        tuple(allowed for allowed in settings.DIRACPULSE_LOCAL_WEB_ORIGINS
              if urlsplit(allowed).hostname == urlsplit(own_origin).hostname)
        if settings.DEBUG else ()
    )
    if origin not in {own_origin, *settings.DIRACPULSE_WEB_ORIGINS, *development_origins}:
        raise PermissionDenied({'detail': 'Unrecognized web app origin.', 'code': 'web_origin_denied'})
    if not request.is_secure() and origin not in development_origins:
        raise PermissionDenied({'detail': 'HTTPS is required.', 'code': 'https_required'})


def _diracpulse_response(request, tokens, web=False):
    payload = {field: tokens[field] for field in ('access', 'access_expires_in', 'session_id')}
    if not web:
        payload.update(refresh=tokens['refresh'], rotation_key=tokens['rotation_key'])
    response = Response(payload, headers={'Cache-Control': 'no-store'})
    if web:
        response.set_cookie(
            _DIRACPULSE_COOKIE, f"{tokens['refresh']}:{tokens['rotation_key']}",
            httponly=True, secure=request.is_secure(), samesite='Lax',
            path=_DIRACPULSE_COOKIE_PATH, max_age=tokens['refresh_max_age'],
        )
    return response


class DiracPulseAwareRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        if RefreshToken(attrs['refresh']).get('diracpulse'):
            raise TokenError('Use the DiracPulse refresh endpoint.')
        return super().validate(attrs)


class DiracPulseAwareRefreshView(TokenRefreshView):
    serializer_class = DiracPulseAwareRefreshSerializer


class EmployeeSessionView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    web = False
    logout = False

    def post(self, request):
        if self.web:
            _check_diracpulse_origin(request)
            refresh, _, key = request.COOKIES.get(_DIRACPULSE_COOKIE, '').partition(':')
        else:
            refresh = request.data.get('refresh') if isinstance(request.data, Mapping) else None
            key = request.data.get('rotation_key') if isinstance(request.data, Mapping) else None
        headers = {'Cache-Control': 'no-store'}
        try:
            if not isinstance(refresh, str) or not isinstance(key, str) or not refresh or len(key) != 64:
                raise TokenError('Invalid DiracPulse session.')
            if not self.logout:
                return _diracpulse_response(request, rotate_session(refresh, key), self.web)
            revoke_session(refresh, key)
        except TokenError:
            if not self.logout:
                return Response({'code': 'session_invalid', 'detail': 'Sign in again.'}, status=401, headers=headers)
        response = Response(status=204, headers=headers)
        if self.web:
            response.delete_cookie(_DIRACPULSE_COOKIE, path=_DIRACPULSE_COOKIE_PATH, samesite='Lax')
        return response


class EmployeeLoginView(APIView):
    """Employee website password login."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        if request.query_params.get('client') in ('diracpulse-web', 'diracpulse-native'):
            return Response({'code': 'mobile_sign_in_unavailable'}, status=403, headers={'Cache-Control': 'no-store'})
        serializer = EmployeeLoginSerializer(data=request.data)

        if not serializer.is_valid():
            for field_errors in serializer.errors.values():
                for err in (field_errors if isinstance(field_errors, list) else [field_errors]):
                    code = getattr(err, "code", None)
                    if code == "inactive":
                        return Response(
                            {"detail": "Pending admin approval"},
                            status=status.HTTP_403_FORBIDDEN,
                        )

            detail = ""
            if "non_field_errors" in serializer.errors:
                err_list = serializer.errors["non_field_errors"]
                detail = err_list[0] if isinstance(err_list, list) and err_list else str(err_list)
            elif serializer.errors:
                first_val = next(iter(serializer.errors.values()))
                detail = first_val[0] if isinstance(first_val, list) and first_val else str(first_val)

            return Response(
                {"detail": detail or "Unable to log in with provided credentials.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        return _employee_password_response(request, serializer.validated_data['user'])


def _employee_password_response(request, user, *, message='Login successful'):
    # Generate tokens
    token_serializer = EmployeeTokenSerializer({'user': user})

    response_data = {
        'success': True,
        'message': message,
        'access': None,
        'refresh': None,
        'employee': None,
    }

    response_data.update(token_serializer.data)
    response = Response(response_data, status=status.HTTP_200_OK, headers={'Cache-Control': 'no-store'})
    if response_data.get("access"):
        response.set_cookie(
            "access_token",
            response_data.get("access"),
            httponly=True,
            samesite="Lax",
            secure=request.is_secure(),
            path="/",
        )
    if response_data.get("refresh"):
        response.set_cookie(
            "refresh_token",
            response_data.get("refresh"),
            httponly=True,
            samesite="Lax",
            secure=request.is_secure(),
            path="/",
        )
    return response



class EmployeeRegisterView(DebugForce200Mixin, APIView):
    """
    Employee registration endpoint
    Creates new employee account in inactive status (awaiting admin approval)
    """
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = EmployeeRegisterSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        employee = serializer.save()

        response_data = {
            'success': True,
            'message': 'Registration successful. Please wait for admin approval.',
            'employee_id': employee.employee_id,
            'status': employee.status,
        }

        return Response(response_data, status=status.HTTP_201_CREATED)
