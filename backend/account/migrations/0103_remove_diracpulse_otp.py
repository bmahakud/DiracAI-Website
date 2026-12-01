from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [('account', '0102_diracpulse_otp')]

    operations = [migrations.DeleteModel(name='DiracPulseOTP')]
