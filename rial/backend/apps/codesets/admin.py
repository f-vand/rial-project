from django.contrib import admin
from .models import CodeSet, CodeValue

@admin.register(CodeSet)
class CodeSetAdmin(admin.ModelAdmin):
    list_display = ("key", "name", "tenant_extendable")
    search_fields = ("key", "name")

@admin.register(CodeValue)
class CodeValueAdmin(admin.ModelAdmin):
    list_display = ("codeset", "value", "label", "company", "is_active", "sort_order")
    list_filter = ("codeset", "is_active", "company")
    search_fields = ("value", "label")
    ordering = ("codeset", "company", "sort_order", "value")
