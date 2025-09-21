from django.db import models
class AuditEvent(models.Model):
    scope = models.CharField(max_length=10, choices=[("owner","owner"),("tenant","tenant")])
    company = models.ForeignKey('tenants.Company', null=True, blank=True, on_delete=models.SET_NULL)
    actor = models.ForeignKey('accounts.User', null=True, blank=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=120)
    object_type = models.CharField(max_length=120)
    object_id = models.CharField(max_length=64)
    ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
