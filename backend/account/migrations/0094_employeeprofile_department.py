from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("account", "0093_office_location"),
    ]

    operations = [
        migrations.AddField(
            model_name="employeeprofile",
            name="department",
            field=models.CharField(blank=True, default="", max_length=100),
        ),
    ]
