from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [('account', '0103_remove_diracpulse_otp')]

    operations = [migrations.DeleteModel(name='OTPVerification')]
