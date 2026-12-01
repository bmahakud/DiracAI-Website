from django.db import migrations, models


def migrate_peon_profiles(apps, schema_editor):
    EmployeeProfile = apps.get_model("account", "EmployeeProfile")
    PeonProfile = apps.get_model("account", "PeonProfile")
    db = schema_editor.connection.alias

    used_ids = set(EmployeeProfile.objects.using(db).values_list("employee_id", flat=True))
    for peon in PeonProfile.objects.using(db).select_related("user").order_by("pk"):
        if EmployeeProfile.objects.using(db).filter(user_id=peon.user_id).exists():
            continue

        # Prefer the existing Peon ID. If it conflicts with an employee ID,
        # namespace the migrated ID while preserving the original on PeonProfile.
        employee_id = peon.peon_id
        if employee_id in used_ids:
            base = f"PEON-{peon.peon_id}"[:50]
            employee_id = base
            suffix = 2
            while employee_id in used_ids:
                tail = f"-{suffix}"
                employee_id = f"{base[:50 - len(tail)]}{tail}"
                suffix += 1

        EmployeeProfile.objects.using(db).create(
            user_id=peon.user_id,
            employee_id=employee_id,
            phone=peon.phone,
            designation="Peon",
            employee_kind="peon",
            status="active" if peon.is_active else "inactive",
        )
        used_ids.add(employee_id)


def reverse_migration(apps, schema_editor):
    EmployeeProfile = apps.get_model("account", "EmployeeProfile")
    PeonProfile = apps.get_model("account", "PeonProfile")
    db = schema_editor.connection.alias
    # Remove generated EmployeeProfiles only when nothing else now depends on
    # them. Otherwise retain them so reversing this migration cannot cascade
    # into employee documents, requests, project memberships, or other data.
    peon_user_ids = PeonProfile.objects.using(db).values_list("user_id", flat=True)
    for employee in EmployeeProfile.objects.using(db).filter(user_id__in=peon_user_ids, employee_kind="peon"):
        has_dependents = False
        for relation in employee._meta.related_objects:
            related_model = relation.related_model
            field_name = relation.field.name
            try:
                if related_model._base_manager.using(db).filter(**{field_name: employee.pk}).exists():
                    has_dependents = True
                    break
            except Exception:
                # Preserve the employee row if a relation cannot be checked.
                has_dependents = True
                break
        if not has_dependents:
            employee.delete(using=db)


class Migration(migrations.Migration):
    dependencies = [("account", "0088_peonexpense_peonprofile")]

    operations = [
        migrations.AddField(
            model_name="employeeprofile",
            name="employee_kind",
            field=models.CharField(
                choices=[("employee", "Employee"), ("peon", "Peon")],
                default="employee",
                max_length=20,
            ),
        ),
        migrations.RunPython(migrate_peon_profiles, reverse_migration),
    ]
