import uuid

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [('account', '0104_remove_employee_otp_verification')]

    operations = [
        migrations.CreateModel(
            name='DiracPulseOTPChallenge',
            fields=[
                ('phone_key', models.CharField(max_length=64, primary_key=True, serialize=False)),
                ('challenge_id', models.UUIDField(default=uuid.uuid4, editable=False)),
                ('expires_at', models.DateTimeField(db_index=True)),
                ('resend_at', models.DateTimeField()),
                ('attempts', models.PositiveSmallIntegerField(default=0)),
                ('resends', models.PositiveSmallIntegerField(default=0)),
                ('consumed', models.BooleanField(default=False)),
                ('employee', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='account.employeeprofile')),
            ],
        ),
        migrations.CreateModel(
            name='DiracPulseOTPRateLimit',
            fields=[
                ('key', models.CharField(max_length=64, primary_key=True, serialize=False)),
                ('count', models.PositiveSmallIntegerField(default=0)),
                ('expires_at', models.DateTimeField(db_index=True)),
            ],
        ),
    ]
