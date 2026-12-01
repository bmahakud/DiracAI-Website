from django.db import migrations


class Migration(migrations.Migration):
    """Remove attendance models from Django state without dropping their tables.

    Earlier attendance migrations may already have been applied to databases
    containing attendance records. Keeping database_operations empty leaves
    those tables and records untouched while the application stops exposing
    the models.
    """

    dependencies = [
        ("account", "0094_employeeprofile_department"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.DeleteModel(name="OfficeLocation"),
                migrations.DeleteModel(name="AttendancePunch"),
            ],
        ),
    ]
