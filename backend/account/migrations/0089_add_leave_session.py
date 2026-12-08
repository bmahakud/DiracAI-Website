
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('account', '0088_auto_20261116_1013'),
    ]

    operations = [
        migrations.AddField(
            model_name='leaverequest',
            name='session',
            field=models.CharField(
                choices=[
                    ('full_day', 'Full Day'),
                    ('first_half', 'First Half'),
                    ('second_half', 'Second Half'),
                ],
                default='full_day',
                max_length=20,
            ),
        ),
    ]
