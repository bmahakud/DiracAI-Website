from uuid import uuid4

from django.db import migrations, models
from django.utils.crypto import salted_hmac


def backfill_phone_fingerprints(apps, schema_editor):
    sessions = apps.get_model('account', 'DiracPulseSession').objects.using(schema_editor.connection.alias)
    for session in sessions.select_related('employee').iterator():
        number = session.employee.phone.strip().removeprefix('+91')
        session.phone_fingerprint = salted_hmac('diracpulse.phone', number, algorithm='sha256').hexdigest()
        session.save(update_fields=['phone_fingerprint'])


class Migration(migrations.Migration):
    dependencies = [('account', '0101_missing_checkout')]

    operations = [
        migrations.AddField(
            model_name='diracpulsesession',
            name='phone_fingerprint',
            field=models.CharField(default='', editable=False, max_length=64),
            preserve_default=False,
        ),
        migrations.RunPython(backfill_phone_fingerprints, migrations.RunPython.noop),
        migrations.CreateModel(
            name='DiracPulseOTP',
            fields=[
                ('id', models.UUIDField(default=uuid4, editable=False, primary_key=True, serialize=False)),
                ('digest', models.CharField(max_length=64)),
                ('sent_at', models.DateTimeField()),
                ('attempts', models.PositiveSmallIntegerField(default=0)),
                ('consumed_at', models.DateTimeField(null=True)),
                ('employee', models.OneToOneField(on_delete=models.CASCADE, to='account.employeeprofile')),
            ],
        ),
    ]
