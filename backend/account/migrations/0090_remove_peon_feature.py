from django.db import migrations


def cleanup_peon_data(apps, schema_editor):
    Account = apps.get_model("account", "Account")
    UserType = apps.get_model("account", "UserType")
    EmployeeProfile = apps.get_model("account", "EmployeeProfile")
    db = schema_editor.connection.alias

    # 1. Update any accounts that had usertype 'Peon' to None (standard user)
    peon_types = UserType.objects.using(db).filter(name__iexact="Peon")
    Account.objects.using(db).filter(usertype__in=peon_types).update(usertype=None)

    # 2. Update EmployeeProfile designation if it was 'Peon'
    EmployeeProfile.objects.using(db).filter(designation__iexact="Peon").update(designation="Office Assistant")

    # 3. Clean up the Peon UserType
    peon_types.delete()


class Migration(migrations.Migration):

    dependencies = [
        ('account', '0089_migrate_peons_to_employees'),
    ]

    operations = [
        migrations.RunPython(cleanup_peon_data, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name='peonprofile',
            name='user',
        ),
        migrations.RemoveField(
            model_name='employeeprofile',
            name='employee_kind',
        ),
        migrations.DeleteModel(
            name='PeonExpense',
        ),
        migrations.DeleteModel(
            name='PeonProfile',
        ),
    ]
