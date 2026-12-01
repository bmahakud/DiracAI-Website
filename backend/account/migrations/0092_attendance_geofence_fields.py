from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("account", "0091_attendance_punch"),
    ]

    operations = [
        migrations.AddField(
            model_name="attendancepunch",
            name="employee_code",
            field=models.CharField(blank=True, default="", max_length=50),
        ),
        migrations.AddField(
            model_name="attendancepunch",
            name="distance_from_office",
            field=models.FloatField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="attendancepunch",
            name="attendance_status",
            field=models.CharField(default="present", max_length=20),
        ),
    ]
