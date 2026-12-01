from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('account', '0097_attendancepunch_location_captured_at')]

    operations = [
        # Migration 0095 removed only model state. Preserve the office table and rows.
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.CreateModel(
                    name="OfficeLocation",
                    fields=[
                        ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                        ("name", models.CharField(max_length=150)),
                        ("address", models.TextField()),
                        ("latitude", models.DecimalField(decimal_places=7, max_digits=10)),
                        ("longitude", models.DecimalField(decimal_places=7, max_digits=10)),
                        ("radius_meters", models.PositiveSmallIntegerField(default=50)),
                        ("updated_at", models.DateTimeField(auto_now=True)),
                    ],
                    options={
                        "verbose_name": "Office location",
                        "verbose_name_plural": "Office location",
                    },
                ),
            ],
        ),
        migrations.AddField(
            model_name='attendancepunch', name='work_mode',
            field=models.CharField(max_length=12, null=True, blank=True),
        ),
        migrations.AddField(
            model_name='attendancepunch', name='selfie',
            field=models.BinaryField(null=True, editable=False),
        ),
        migrations.AddConstraint(
            model_name='attendancepunch',
            constraint=models.UniqueConstraint(
                fields=['employee', 'date', 'punch_type'],
                condition=models.Q(work_mode__isnull=False),
                name='unique_mobile_punch_per_day',
            ),
        ),
    ]
