from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    """Reattach Django's model state to existing attendance tables.

    The database operations are intentionally empty: this project already has
    attendance tables and records from 0091/0092. 0095 retired only model state.
    """
    dependencies = [
        ('account', '0095_retire_attendance_models'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.CreateModel(
                    name='AttendancePunch',
                    fields=[
                        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                        ('punch_type', models.CharField(choices=[('in', 'Check In'), ('out', 'Check Out')], max_length=3)),
                        ('timestamp', models.DateTimeField()),
                        ('date', models.DateField(db_index=True)),
                        ('lat', models.DecimalField(blank=True, decimal_places=7, max_digits=10, null=True)),
                        ('lng', models.DecimalField(blank=True, decimal_places=7, max_digits=10, null=True)),
                        ('accuracy', models.FloatField(blank=True, null=True)),
                        ('address', models.TextField(blank=True, default='')),
                        ('created_at', models.DateTimeField(auto_now_add=True)),
                        ('employee_code', models.CharField(blank=True, default='', max_length=50)),
                        ('distance_from_office', models.FloatField(blank=True, null=True)),
                        ('attendance_status', models.CharField(default='present', max_length=20)),
                        ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='punches', to='account.employeeprofile')),
                    ],
                    options={'ordering': ['-timestamp']},
                ),
                migrations.AddIndex(model_name='attendancepunch', index=models.Index(fields=['employee', 'date'], name='account_att_employe_e356ba_idx')),
                migrations.AddIndex(model_name='attendancepunch', index=models.Index(fields=['employee', 'punch_type', 'date'], name='account_att_employe_752cc0_idx')),
            ],
        ),
    ]
