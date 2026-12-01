from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from account.employee_models import EmployeeProfile


User = get_user_model()


class AdminEmployeeAuthenticationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            username="auth-admin",
            email="auth-admin@example.com",
            phoneno="9000000101",
            password="test-admin-password",
        )
        self.employee_user = User.objects.create_user(
            username="auth-employee@example.com",
            email="auth-employee@example.com",
            phoneno="9000000102",
            password="test-employee-password",
        )
        self.employee = EmployeeProfile.objects.create(
            user=self.employee_user,
            employee_id="DI99001",
            phone="9000000102",
            designation="Developer",
            status="active",
        )

    def test_admin_gets_tokens_and_can_open_admin_dashboard(self):
        response = self.client.post(
            "/api/token/",
            {"username": self.admin.username, "password": "test-admin-password"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["access"])
        self.assertTrue(response.data["refresh"])

        dashboard = self.client.get(
            "/api/admin/dashboard/",
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}",
        )
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(dashboard.data["user"]["username"], self.admin.username)

        refreshed = self.client.post(
            "/api/token/refresh/",
            {"refresh": response.data["refresh"]},
            format="json",
        )
        self.assertEqual(refreshed.status_code, 200)
        self.assertTrue(refreshed.data["access"])

    def test_invalid_admin_password_is_unauthorized(self):
        response = self.client.post(
            "/api/token/",
            {"username": self.admin.username, "password": "incorrect"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_admin_account_is_not_accepted_by_employee_login(self):
        response = self.client.post(
            "/api/employee/login/",
            {"login_id": self.admin.username, "password": "test-admin-password"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_invalid_employee_password_is_rejected(self):
        response = self.client.post(
            "/api/employee/login/",
            {"login_id": self.employee_user.email, "password": "incorrect"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_employee_cannot_use_admin_token_endpoint_or_admin_dashboard(self):
        admin_login = self.client.post(
            "/api/token/",
            {
                "username": self.employee_user.username,
                "password": "test-employee-password",
            },
            format="json",
        )
        self.assertEqual(admin_login.status_code, 401)

        employee_login = self.client.post(
            "/api/employee/login/",
            {
                "login_id": self.employee_user.email,
                "password": "test-employee-password",
            },
            format="json",
        )
        self.assertEqual(employee_login.status_code, 200)
        self.assertTrue(employee_login.data["access"])

        dashboard = self.client.get(
            "/api/admin/dashboard/",
            HTTP_AUTHORIZATION=f"Bearer {employee_login.data['access']}",
        )
        self.assertEqual(dashboard.status_code, 403)

    def test_inactive_admin_and_employee_are_rejected(self):
        inactive_admin = User.objects.create_user(
            username="inactive-admin",
            email="inactive-admin@example.com",
            phoneno="9000000103",
            password="test-admin-password",
        )
        inactive_admin.is_staff = True
        inactive_admin.is_active = False
        inactive_admin.save(update_fields=["is_staff", "is_active"])
        admin_response = self.client.post(
            "/api/token/",
            {"username": inactive_admin.username, "password": "test-admin-password"},
            format="json",
        )
        self.assertEqual(admin_response.status_code, 401)

        inactive_employee_user = User.objects.create_user(
            username="inactive-employee@example.com",
            email="inactive-employee@example.com",
            phoneno="9000000104",
            password="test-employee-password",
        )
        EmployeeProfile.objects.create(
            user=inactive_employee_user,
            employee_id="DI99002",
            phone="9000000104",
            status="inactive",
        )
        employee_response = self.client.post(
            "/api/employee/login/",
            {
                "login_id": inactive_employee_user.email,
                "password": "test-employee-password",
            },
            format="json",
        )
        self.assertEqual(employee_response.status_code, 403)
