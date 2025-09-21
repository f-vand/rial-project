from django.contrib import admin
from .models import (PaymentProvider, Plan, PlanPrice, PlanFeature,
                     ProviderPriceMap, Subscription, UsageCounter,
                     CheckoutSession, Invoice, Payment)

@admin.register(PaymentProvider)
class PaymentProviderAdmin(admin.ModelAdmin):
    list_display = ("key","name","enabled")
    search_fields = ("key","name")

class PlanPriceInline(admin.TabularInline):
    model = PlanPrice
    extra = 0

class PlanFeatureInline(admin.TabularInline):
    model = PlanFeature
    extra = 0

@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ("code","name","is_public","is_active","sort")
    list_filter = ("is_public","is_active")
    ordering = ("sort","code")
    inlines = [PlanPriceInline, PlanFeatureInline]

@admin.register(ProviderPriceMap)
class ProviderPriceMapAdmin(admin.ModelAdmin):
    list_display = ("provider","plan_price","external_price_id","is_active")
    list_filter = ("provider","plan_price__currency","plan_price__interval")

@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ("company","plan","plan_price","status","current_period_end","cancel_at_period_end")
    list_filter = ("status","plan","plan_price__interval")
    search_fields = ("company__name","external_subscription_id","external_customer_id")

@admin.register(CheckoutSession)
class CheckoutSessionAdmin(admin.ModelAdmin):
    list_display = ("company","provider","plan_price","external_session_id","status","created_at")
    list_filter = ("provider","status","plan_price__interval")

@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ("number","company","provider","amount","currency","status","due_at","paid_at")
    list_filter = ("status","provider","currency")
    search_fields = ("number","company__name")

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("invoice","method","amount","currency","status","received_at","reference")
    list_filter = ("status","method","currency")
    search_fields = ("invoice__number","reference")
