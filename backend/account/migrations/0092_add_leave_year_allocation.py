from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('account', '0091_add_leave_day_allocation'),
    ]

    operations = [
        migrations.CreateModel(
            name='LeaveYearAllocation',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID',
                    ),
                ),
                (
                    'year',
                    models.PositiveIntegerField(),
                ),
                (
                    'paid_days',
                    models.DecimalField(
                        max_digits=5,
                        decimal_places=1,
                        default=0,
                    ),
                ),
                (
                    'unpaid_days',
                    models.DecimalField(
                        max_digits=5,
                        decimal_places=1,
                        default=0,
                    ),
                ),
                (
                    'leave_request',
                    models.ForeignKey(
                        to='account.leaverequest',
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='year_allocations',
                    ),
                ),
            ],
            options={
                'ordering': ['year'],
                'unique_together': {('leave_request', 'year')},
            },
        ),
    ]