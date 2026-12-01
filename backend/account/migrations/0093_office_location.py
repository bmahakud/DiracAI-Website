from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("account", "0092_attendance_geofence_fields"),
    ]

    operations = [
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
    ]
