from django.db import connection
from django.test import SimpleTestCase, TestCase
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from account.models import Project
from account.serializers import ProjectSerializer, PublicProjectSerializer


class PublicProjectSerializerUnitTests(SimpleTestCase):
    def test_public_project_serializer_omits_employee_team_member_fields(self):
        public_fields = PublicProjectSerializer().fields
        full_fields = ProjectSerializer().fields

        self.assertNotIn("employee_team_members", public_fields)
        self.assertNotIn("employee_team_members_data", public_fields)
        self.assertIn("employee_team_members", full_fields)
        self.assertIn("employee_team_members_data", full_fields)
        self.assertIn("image", public_fields)
        self.assertIn("banner_image", public_fields)
        self.assertIn("pdf_booklet_url", public_fields)


class PublicProjectsPayloadTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.project = Project.objects.create(
            title="Public Proj",
            description="D",
            status="planned",
            category="mobile",
        )

    def test_projects_list_does_not_include_employee_team_members(self):
        with CaptureQueriesContext(connection) as ctx:
            res = self.client.get("/api/projects/")
        self.assertEqual(res.status_code, 200)
        items = res.json()
        self.assertTrue(any(p.get("id") == self.project.id for p in items))
        for p in items:
            self.assertNotIn("employee_team_members", p)
            self.assertNotIn("employee_team_members_data", p)
        self.assertFalse(
            any("account_employeeprofile" in q["sql"] for q in ctx.captured_queries)
        )

    def test_projects_detail_does_not_include_employee_team_members(self):
        with CaptureQueriesContext(connection) as ctx:
            res = self.client.get(f"/api/projects/{self.project.id}/")
        self.assertEqual(res.status_code, 200)
        payload = res.json()
        self.assertNotIn("employee_team_members", payload)
        self.assertNotIn("employee_team_members_data", payload)
        self.assertFalse(
            any("account_employeeprofile" in q["sql"] for q in ctx.captured_queries)
        )
