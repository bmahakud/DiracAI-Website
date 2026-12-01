from django.urls import path
from account.employee_views import (
    EmployeeLoginView,
    EmployeeRegisterView,
    EmployeeSessionView,
)

from account.employee_otp_views import EmployeeOTPView

app_name = 'employee'

urlpatterns = [
    path('login/', EmployeeLoginView.as_view(), name='login'),
    path('session/otp/request/', EmployeeOTPView.as_view(operation='request'), name='session-otp-request'),
    path('session/otp/verify/', EmployeeOTPView.as_view(operation='verify'), name='session-otp-verify'),
    path('session/otp/resend/', EmployeeOTPView.as_view(operation='resend'), name='session-otp-resend'),
    path('login/request/', EmployeeOTPView.as_view(operation='request', legacy=True), name='login-request'),
    path('otp/verify/', EmployeeOTPView.as_view(operation='verify', legacy=True), name='otp-verify'),
    path('otp/resend/', EmployeeOTPView.as_view(operation='resend', legacy=True), name='otp-resend'),

    path('session/refresh/', EmployeeSessionView.as_view(web=True), name='web-refresh'),
    path('session/logout/', EmployeeSessionView.as_view(web=True, logout=True), name='web-logout'),

    path('session/native/refresh/', EmployeeSessionView.as_view(), name='native-refresh'),
    path('session/native/logout/', EmployeeSessionView.as_view(logout=True), name='native-logout'),


    # Registration
    path('register/', EmployeeRegisterView.as_view(), name='register'),
]
