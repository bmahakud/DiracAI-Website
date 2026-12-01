from importlib import import_module

from django.db import migrations, models


# 0106 retired these models in state only. Restore that state against the
# existing tables, then add the metadata required by the new OTP flow.
previous_tables = import_module('account.migrations.0105_diracpulse_msg91_otp').Migration.operations


class Migration(migrations.Migration):
    dependencies = [('account', '0106_retire_diracpulse_otp')]

    operations = [
        migrations.SeparateDatabaseAndState(state_operations=previous_tables),
        migrations.AddField('diracpulseotpchallenge', 'client', models.CharField(blank=True, max_length=20)),
        migrations.AddField('diracpulseotpchallenge', 'created_at', models.DateTimeField(null=True)),
        migrations.AddField('diracpulseotpchallenge', 'sent_at', models.DateTimeField(null=True)),
        migrations.AddField('diracpulseotpchallenge', 'verified_at', models.DateTimeField(null=True)),
        migrations.AddField('diracpulseotpchallenge', 'provider_request_id', models.CharField(blank=True, max_length=128)),
        migrations.AddField('diracpulseotpchallenge', 'credential_key', models.CharField(blank=True, max_length=64)),
        migrations.AddField('diracpulseotpratelimit', 'request_times', models.JSONField(default=list)),
    ]
