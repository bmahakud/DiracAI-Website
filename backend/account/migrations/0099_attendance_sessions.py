from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [('account', '0098_mobile_attendance')]
    operations = [
        migrations.AddField(
            model_name='attendancepunch',
            name='check_in',
            field=models.OneToOneField(
                to='account.attendancepunch', null=True, blank=True,
                on_delete=django.db.models.deletion.RESTRICT, related_name='paired_checkout',
            ),
        ),
        migrations.RemoveConstraint(
            model_name='attendancepunch', name='unique_mobile_punch_per_day',
        ),
    ]
