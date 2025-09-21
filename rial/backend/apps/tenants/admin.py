from django.contrib import admin
from .models import Company

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    # Keep to fields that actually exist on Company
    list_display = ("id", "name")
    search_fields = ("name",)
    # Remove list_filter for a non-existent field like "status"
    # list_filter = ("status",)

