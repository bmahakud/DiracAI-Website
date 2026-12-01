from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [('account', '0105_diracpulse_msg91_otp')]

    operations = [
        # Retire the ORM models without deleting historical challenge records.
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.DeleteModel(name='DiracPulseOTPChallenge'),
                migrations.DeleteModel(name='DiracPulseOTPRateLimit'),
            ],
        ),
    ]
