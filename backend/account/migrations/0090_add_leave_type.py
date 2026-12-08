from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('account', '0089_add_leave_session'),
    ]

    operations = [
        migrations.AddField(
            model_name='leaverequest',
            name='leave_type',
            field=models.CharField(
                choices=[
                    ('paid', 'Paid Leave'),
                    ('unpaid', 'Unpaid Leave'),
                ],
                default='paid',
                max_length=10,
            ),
        ),
    ]