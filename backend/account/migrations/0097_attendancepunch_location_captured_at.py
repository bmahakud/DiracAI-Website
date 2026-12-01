from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('account', '0096_restore_attendance_state'),
    ]

    operations = [
        migrations.AddField(
            model_name='attendancepunch',
            name='location_captured_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
