import uuid

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [('account', '0099_attendance_sessions')]
    operations = [
        migrations.CreateModel(
            name='DiracPulseSession',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('password_fingerprint', models.CharField(max_length=64, editable=False)),
                ('current_jti', models.CharField(max_length=255, editable=False)),
                ('previous_jti', models.CharField(max_length=255, blank=True, editable=False)),
                ('expires_at', models.DateTimeField(db_index=True)),
                ('revoked_at', models.DateTimeField(null=True, blank=True)),
                ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='diracpulse_sessions', to='account.employeeprofile')),
            ],
        ),
        migrations.AddField(
            model_name='attendancepunch',
            name='submission_digest',
            field=models.CharField(max_length=64, null=True, editable=False),
        ),
        migrations.AddConstraint(
            model_name='attendancepunch',
            constraint=models.UniqueConstraint(fields=['employee', 'submission_digest'], name='unique_attendance_submission'),
        ),
    ]
