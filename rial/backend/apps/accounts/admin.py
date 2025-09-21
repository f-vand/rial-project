from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User  # or CustomUser if that's your class name

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "company", "is_staff", "is_active", "is_superuser")
    list_select_related = ("company",)

    fieldsets = BaseUserAdmin.fieldsets + (
        ("Tenant", {"fields": ("company",)}),
    )

    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("Tenant", {"classes": ("wide",), "fields": ("company",)}),
    )
