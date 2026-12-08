import uuid
from django.db import models, router, transaction
from django.contrib.auth import get_user_model
from django.utils import timezone

User = get_user_model()


class EmployeeProfile(models.Model):
    """
    Employee profile model to store employee-specific information
    """
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('on_leave', 'On Leave'),
    ]
    EMPLOYMENT_TYPE_CHOICES = [
        ('full_time', 'Full Time'),
        ('part_time', 'Part Time'),
        ('contract', 'Contract'),
        ('intern', 'Intern'),
        ('consultant', 'Consultant'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    employee_id = models.CharField(max_length=50, unique=True)  # e.g., DI10001
    phone = models.CharField(max_length=20)
    designation = models.CharField(max_length=100, blank=True)
    department = models.CharField(max_length=100, blank=True, default="")
    qualification = models.TextField(blank=True)
    employment_type = models.CharField(max_length=30, choices=EMPLOYMENT_TYPE_CHOICES, blank=True)
    location = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='inactive')
    private_project = models.ForeignKey('account.Project', on_delete=models.SET_NULL, null=True, blank=True, related_name='employees')
    linkedin_url = models.URLField(max_length=500, blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        fields = kwargs.get('update_fields')
        if self._state.adding or (fields is not None and 'phone' not in fields):
            return super().save(*args, **kwargs)

        from account.diracpulse_sessions import phone_fingerprint, revoke_employee_sessions

        using = kwargs.get('using') or router.db_for_write(type(self), instance=self)
        with transaction.atomic(using=using):
            previous = type(self).objects.using(using).select_for_update().filter(pk=self.pk).first()
            result = super().save(*args, **kwargs)
            if previous and phone_fingerprint(previous.phone) != phone_fingerprint(self.phone):
                revoke_employee_sessions(self.pk, using=using)
            return result

    def __str__(self):
        first = getattr(self.user, "firstname", "") or ""
        last = getattr(self.user, "lastname", "") or ""
        full = f"{first} {last}".strip()
        label = full or getattr(self.user, "username", "") or getattr(self.user, "email", "") or str(self.user_id)
        return f"{label} ({self.employee_id})"

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Employee Profile'
        verbose_name_plural = 'Employee Profiles'


class DiracPulseSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='diracpulse_sessions')
    password_fingerprint = models.CharField(max_length=64, editable=False)
    phone_fingerprint = models.CharField(max_length=64, editable=False)
    current_jti = models.CharField(max_length=255, editable=False)
    previous_jti = models.CharField(max_length=255, blank=True, editable=False)
    expires_at = models.DateTimeField(db_index=True)
    revoked_at = models.DateTimeField(null=True, blank=True)


class DiracPulseOTPChallenge(models.Model):
    phone_key = models.CharField(max_length=64, primary_key=True)
    challenge_id = models.UUIDField(default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(EmployeeProfile, null=True, on_delete=models.SET_NULL)
    expires_at = models.DateTimeField(db_index=True)
    resend_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    resends = models.PositiveSmallIntegerField(default=0)
    consumed = models.BooleanField(default=False)
    client = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(null=True)
    sent_at = models.DateTimeField(null=True)
    verified_at = models.DateTimeField(null=True)
    provider_request_id = models.CharField(max_length=128, blank=True)
    credential_key = models.CharField(max_length=64, blank=True)


class DiracPulseOTPRateLimit(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    count = models.PositiveSmallIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)
    request_times = models.JSONField(default=list)


class AttendancePunch(models.Model):
    """One immutable check-in or check-out event for an employee.

    This model maps to the attendance table created by migrations 0091/0092.
    """
    PUNCH_CHOICES = [('in', 'Check In'), ('out', 'Check Out')]

    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='punches')
    punch_type = models.CharField(max_length=3, choices=PUNCH_CHOICES)
    timestamp = models.DateTimeField()
    date = models.DateField(db_index=True)
    lat = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    lng = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    accuracy = models.FloatField(null=True, blank=True)
    check_in = models.OneToOneField(
        'self', on_delete=models.RESTRICT, null=True, blank=True, related_name='paired_checkout',
    )
    location_captured_at = models.DateTimeField(null=True, blank=True)
    checkout_deadline = models.DateTimeField(null=True, editable=False)
    work_mode = models.CharField(max_length=12, null=True, blank=True)
    selfie = models.BinaryField(null=True, editable=False)
    submission_digest = models.CharField(max_length=64, null=True, editable=False)
    address = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    employee_code = models.CharField(max_length=50, blank=True, default='')
    distance_from_office = models.FloatField(null=True, blank=True)
    attendance_status = models.CharField(max_length=20, default='present')

    class Meta:
        ordering = ['-timestamp']
        constraints = [
            models.UniqueConstraint(fields=['employee', 'submission_digest'], name='unique_attendance_submission'),
        ]
        indexes = [
            models.Index(fields=['employee', 'date'], name='account_att_employe_e356ba_idx'),
            models.Index(fields=['employee', 'punch_type', 'date'], name='account_att_employe_752cc0_idx'),
        ]


class AttendanceCheckoutCorrection(models.Model):
    checkout = models.OneToOneField(AttendancePunch, on_delete=models.CASCADE, related_name='checkout_correction')
    administrator = models.ForeignKey(User, null=True, on_delete=models.SET_NULL)
    administrator_identity = models.CharField(max_length=255)
    reason = models.CharField(max_length=500)
    corrected_at = models.DateTimeField(auto_now_add=True)


class OfficeLocation(models.Model):
    name = models.CharField(max_length=150)
    address = models.TextField()
    latitude = models.DecimalField(max_digits=10, decimal_places=7)
    longitude = models.DecimalField(max_digits=10, decimal_places=7)
    radius_meters = models.PositiveSmallIntegerField(default=50)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Office location'
        verbose_name_plural = 'Office location'


class LeaveRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
    ]
    SESSION_CHOICES = [
        ('full_day', 'Full Day'),
        ('first_half', 'First Half'),
        ('second_half', 'Second Half'),
    ]
    LEAVE_TYPE_CHOICES = [
        ('paid', 'Paid Leave'),
        ('unpaid', 'Unpaid Leave'),
    ]

    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='leave_requests')
    start_date = models.DateField()
    end_date = models.DateField()

    session = models.CharField(
        max_length=20,
        choices=SESSION_CHOICES,
        default='full_day'
    )
    leave_type = models.CharField(
        max_length=10,
        choices=LEAVE_TYPE_CHOICES,
        default='paid'
    )
    paid_days = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        default=0
    )
    unpaid_days = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        default=0
    )

    reason = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

class LeaveYearAllocation(models.Model):
    leave_request = models.ForeignKey(
        LeaveRequest,
        on_delete=models.CASCADE,
        related_name='year_allocations'
    )

    year = models.PositiveIntegerField()

    paid_days = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        default=0
    )

    unpaid_days = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        default=0
    )

    class Meta:
        unique_together = ('leave_request', 'year')
        ordering = ['year']

    def __str__(self):
        return f"Leave {self.leave_request_id} - {self.year}"

class OvertimeRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
    ]

    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='overtime_requests')
    date = models.DateField()
    hours = models.DecimalField(max_digits=5, decimal_places=2)
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']


class EmployeeDocument(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    ]

    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    document_type = models.CharField(max_length=100, blank=True)
    file = models.FileField(upload_to='employee-documents/')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-uploaded_at']


class EmployeeTicket(models.Model):
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]

    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]

    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='tickets')
    ticket_number = models.CharField(max_length=32, unique=True, blank=True)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_employee_tickets')
    assigned_to = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tickets'
    )

    # Supports multiple assignees while keeping assigned_to
    # for backward compatibility with existing data/APIs.
    assignees = models.ManyToManyField(
        EmployeeProfile,
        blank=True,
        related_name='assigned_tickets_many'
    )
    assigned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_employee_tickets')
    assigned_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        creating = self.pk is None
        super().save(*args, **kwargs)
        if (creating or not self.ticket_number) and self.pk and not self.ticket_number:
            year = timezone.now().year
            self.ticket_number = f"TCK-{year}-{int(self.pk):06d}"
            super().save(update_fields=["ticket_number"])

    class Meta:
        ordering = ['-created_at']
        ordering = ['-updated_at', '-id']
        indexes = [
            models.Index(fields=["ticket_number"]),
            models.Index(fields=["status", "priority", "created_at"]),
            models.Index(fields=["assigned_to", "created_at"]),
        ]


class EmployeeTicketAssignmentHistory(models.Model):
    ticket = models.ForeignKey(EmployeeTicket, on_delete=models.CASCADE, related_name='assignment_history')
    from_employee = models.ForeignKey(EmployeeProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='ticket_assignment_from_events')
    to_employee = models.ForeignKey(EmployeeProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='ticket_assignment_to_events')
    by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='ticket_assignment_events')
    reason = models.TextField(blank=True)
    at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.ticket_id:
            EmployeeTicket.objects.filter(pk=self.ticket_id).update(updated_at=timezone.now())

    class Meta:
        ordering = ['-at']
        indexes = [
            models.Index(fields=["ticket", "at"]),
        ]


class EmployeeTicketAttachment(models.Model):
    ticket = models.ForeignKey(EmployeeTicket, on_delete=models.CASCADE, related_name='attachments')
    comment = models.ForeignKey(
        'EmployeeTicketComment',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='attachments',
    )
    file = models.FileField(upload_to='employee-ticket-attachments/')
    file_name = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.ticket_id:
            EmployeeTicket.objects.filter(pk=self.ticket_id).update(updated_at=timezone.now())

    def delete(self, *args, **kwargs):
        tid = self.ticket_id
        super().delete(*args, **kwargs)
        if tid:
            EmployeeTicket.objects.filter(pk=tid).update(updated_at=timezone.now())

    class Meta:
        ordering = ['-uploaded_at']


class EmployeeTicketComment(models.Model):
    ticket = models.ForeignKey(EmployeeTicket, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='employee_ticket_comments')
    author_employee = models.ForeignKey(EmployeeProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='ticket_comments')
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.ticket_id:
            EmployeeTicket.objects.filter(pk=self.ticket_id).update(updated_at=timezone.now())

    def delete(self, *args, **kwargs):
        tid = self.ticket_id
        super().delete(*args, **kwargs)
        if tid:
            EmployeeTicket.objects.filter(pk=tid).update(updated_at=timezone.now())

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=["ticket", "created_at"]),
        ]


class PrivateProjectPlan(models.Model):
    project = models.OneToOneField('account.Project', on_delete=models.CASCADE, related_name='private_project_plan')
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    timeline = models.CharField(max_length=255, blank=True)
    project_name = models.CharField(max_length=255, blank=True)
    project_description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']


class PrivateProjectAssignment(models.Model):
    STATUS_CHOICES = [
        ('assigned', 'Assigned'),
        ('ongoing', 'Ongoing'),
        ('in_progress', 'In Progress'),
        ('review', 'Review'),
        ('completed', 'Completed'),
        ('on_hold', 'On Hold'),
        ('on-hold', 'On Hold'),
    ]

    plan = models.ForeignKey(PrivateProjectPlan, on_delete=models.CASCADE, related_name='assignments')
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='private_project_assignments')
    designation = models.CharField(max_length=120, blank=True, default="")
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    work = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='assigned')
    admin_comment = models.TextField(blank=True)
    employee_comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('plan', 'employee'),)
        ordering = ['employee_id', '-updated_at']


class PrivateProjectDailyUpdate(models.Model):
    assignment = models.ForeignKey(PrivateProjectAssignment, on_delete=models.CASCADE, related_name='daily_updates')
    date = models.DateField()
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-created_at']


class PrivateProjectTicketAssignment(models.Model):
    plan = models.ForeignKey(PrivateProjectPlan, on_delete=models.CASCADE, related_name='ticket_assignments')
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='private_project_ticket_assignments')
    ticket = models.ForeignKey(EmployeeTicket, on_delete=models.CASCADE, related_name='private_plan_assignments')
    assign_date = models.DateField(blank=True, null=True)
    expire_date = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('plan', 'employee', 'ticket'),)
        ordering = ['-updated_at']


class PrivateProjectAttachment(models.Model):
    project = models.ForeignKey('account.Project', on_delete=models.CASCADE, related_name='work_plan_attachments')
    plan = models.ForeignKey(PrivateProjectPlan, on_delete=models.CASCADE, related_name='attachments', null=True, blank=True)
    file = models.FileField(upload_to='project-work-plan-attachments/', null=True, blank=True)
    file_name = models.CharField(max_length=255, blank=True, default='')
    title = models.CharField(max_length=255, blank=True, default='')
    file_size = models.BigIntegerField(null=True, blank=True)
    link_url = models.URLField(max_length=1000, blank=True, default='')
    uploaded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='uploaded_project_attachments'
    )
    uploader_name = models.CharField(max_length=255, blank=True, default='')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['uploaded_at', 'id']

    def delete(self, *args, **kwargs):
        if self.file:
            try:
                self.file.delete(save=False)
            except Exception:
                pass
        super().delete(*args, **kwargs)


class CurrentProjectPlan(models.Model):
    project = models.OneToOneField('account.Project', on_delete=models.CASCADE, related_name='current_project_plan')
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    timeline = models.CharField(max_length=255, blank=True)
    project_name = models.CharField(max_length=255, blank=True)
    project_description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']


class CurrentProjectAssignment(models.Model):
    STATUS_CHOICES = [
        ('assigned', 'Assigned'),
        ('ongoing', 'Ongoing'),
        ('in_progress', 'In Progress'),
        ('review', 'Review'),
        ('completed', 'Completed'),
        ('on_hold', 'On Hold'),
        ('on-hold', 'On Hold'),
    ]

    plan = models.ForeignKey(CurrentProjectPlan, on_delete=models.CASCADE, related_name='assignments')
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='current_project_assignments')
    designation = models.CharField(max_length=120, blank=True, default="")
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    work = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='assigned')
    admin_comment = models.TextField(blank=True)
    employee_comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('plan', 'employee'),)
        ordering = ['employee_id', '-updated_at']


class CurrentProjectDailyUpdate(models.Model):
    assignment = models.ForeignKey(CurrentProjectAssignment, on_delete=models.CASCADE, related_name='daily_updates')
    date = models.DateField()
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-created_at']


class CurrentProjectTicketAssignment(models.Model):
    plan = models.ForeignKey(CurrentProjectPlan, on_delete=models.CASCADE, related_name='ticket_assignments')
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='current_project_ticket_assignments')
    ticket = models.ForeignKey(EmployeeTicket, on_delete=models.CASCADE, related_name='plan_assignments')
    assign_date = models.DateField(blank=True, null=True)
    expire_date = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('plan', 'employee', 'ticket'),)
        ordering = ['-updated_at']



class DailyReport(models.Model):
    employee = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.CASCADE,
        related_name="daily_reports",
    )
    date = models.DateField(db_index=True)
    work_completed = models.TextField(blank=True, default="")
    work_in_progress = models.TextField(blank=True, default="")
    pending_work = models.TextField(blank=True, default="")
    attachment = models.FileField(upload_to="daily-reports/", null=True, blank=True)
    attachment_name = models.CharField(max_length=255, blank=True, default="")
    tickets = models.ManyToManyField(
        EmployeeTicket,
        blank=True,
        related_name="daily_reports",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [
            models.Index(fields=["employee", "date"]),
            models.Index(fields=["date"]),
        ]

    def __str__(self):
        return f"Daily Report - {self.employee} - {self.date}"

    def delete(self, *args, **kwargs):
        if self.attachment:
            try:
                self.attachment.delete(save=False)
            except Exception:
                pass
        super().delete(*args, **kwargs)

