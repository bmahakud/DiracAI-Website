from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('account', '0090_add_leave_type'),
    ]

    operations = [
        migrations.AddField(
            model_name='leaverequest',
            name='paid_days',
            field=models.DecimalField(
                decimal_places=1,
                default=0,
                max_digits=5,
            ),
        ),
        migrations.AddField(
            model_name='leaverequest',
            name='unpaid_days',
            field=models.DecimalField(
                decimal_places=1,
                default=0,
                max_digits=5,
            ),
        ),
    ]