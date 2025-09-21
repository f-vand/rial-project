from django.contrib.auth.models import AbstractUser
from django.db import models
class User(AbstractUser):
    company = models.ForeignKey('tenants.Company', null=True, blank=True, on_delete=models.SET_NULL)
    # future: 2FA flags, device/session tracking
