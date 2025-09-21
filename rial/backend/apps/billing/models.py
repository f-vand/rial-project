from django.db import models
from django.utils import timezone

class PaymentProvider(models.Model):
    key = models.CharField(max_length=50, unique=True)     # "stripe","paypal","offline_wire","offline_cash"
    name = models.CharField(max_length=100)
    enabled = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)  # credentials, bank instructions, etc.
    def __str__(self): return self.name

class Plan(models.Model):
    code = models.CharField(max_length=64, unique=True)    # "free","pro","enterprise"
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    is_public = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    sort = models.IntegerField(default=0)
    def __str__(self): return self.name

class PlanPrice(models.Model):
    INTERVALS = (("month","Monthly"),("year","Yearly"))
    plan = models.ForeignKey(Plan, on_delete=models.CASCADE, related_name="prices")
    currency = models.CharField(max_length=8, default="CAD")
    unit_amount = models.PositiveIntegerField()            # cents; 0 for free
    interval = models.CharField(max_length=10, choices=INTERVALS)
    trial_days = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    class Meta:
        unique_together = (("plan","currency","interval"),)
    def __str__(self): return f"{self.plan.code}-{self.currency}-{self.interval}"

class PlanFeature(models.Model):
    plan = models.ForeignKey(Plan, on_delete=models.CASCADE, related_name="features")
    key = models.CharField(max_length=100)                 # e.g. "users.max","reports.auto"
    value = models.CharField(max_length=255)               # store as string; parse by feature type codeset
    class Meta:
        unique_together = (("plan","key"),)

class ProviderPriceMap(models.Model):
    provider = models.ForeignKey(PaymentProvider, on_delete=models.CASCADE)
    plan_price = models.ForeignKey(PlanPrice, on_delete=models.CASCADE, related_name="provider_maps")
    external_price_id = models.CharField(max_length=200, blank=True)     # Stripe price_*, PayPal plan_id, etc.
    external_product_id = models.CharField(max_length=200, blank=True)
    is_active = models.BooleanField(default=True)
    class Meta:
        unique_together = (("provider","plan_price"),)

class Subscription(models.Model):
    STATUS = (
        ("trialing","Trialing"),("active","Active"),("past_due","Past due"),
        ("canceled","Canceled"),("incomplete","Incomplete"),("unpaid","Unpaid")
    )
    company = models.OneToOneField("tenants.Company", on_delete=models.CASCADE, related_name="subscription")
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT)
    plan_price = models.ForeignKey(PlanPrice, on_delete=models.PROTECT)
    status = models.CharField(max_length=20, choices=STATUS, default="active")
    current_period_start = models.DateTimeField(default=timezone.now)
    current_period_end = models.DateTimeField(null=True, blank=True)
    cancel_at_period_end = models.BooleanField(default=False)
    provider = models.ForeignKey(PaymentProvider, null=True, blank=True, on_delete=models.SET_NULL)
    external_customer_id = models.CharField(max_length=200, blank=True)
    external_subscription_id = models.CharField(max_length=200, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

class UsageCounter(models.Model):
    company = models.ForeignKey("tenants.Company", on_delete=models.CASCADE)
    key = models.CharField(max_length=100)    # e.g. "users.count","reports.generated.24h"
    window_start = models.DateTimeField()
    window_end = models.DateTimeField()
    value = models.IntegerField(default=0)
    class Meta:
        indexes = [models.Index(fields=["company","key","window_start","window_end"])]
        unique_together = (("company","key","window_start","window_end"),)

class CheckoutSession(models.Model):
    company = models.ForeignKey("tenants.Company", on_delete=models.CASCADE)
    plan_price = models.ForeignKey(PlanPrice, on_delete=models.PROTECT)
    provider = models.ForeignKey(PaymentProvider, on_delete=models.PROTECT)
    external_session_id = models.CharField(max_length=255, unique=True)   # cs_*, PayPal order id, etc.
    status = models.CharField(max_length=30, default="open")               # open/complete/expired
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

class Invoice(models.Model):
    company = models.ForeignKey("tenants.Company", on_delete=models.CASCADE)
    plan_price = models.ForeignKey(PlanPrice, on_delete=models.PROTECT)
    provider = models.ForeignKey(PaymentProvider, on_delete=models.PROTECT)   # paypal/offline_wire/offline_cash/stripe
    number = models.CharField(max_length=40, unique=True)                     # e.g. RIAL-2025-000123
    amount = models.PositiveIntegerField()                                    # cents
    currency = models.CharField(max_length=8, default="CAD")
    due_at = models.DateTimeField()
    status = models.CharField(max_length=20, default="open")                  # open/paid/void/refunded
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)

class Payment(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="payments")
    method = models.ForeignKey(PaymentProvider, on_delete=models.PROTECT)     # paypal/offline_wire/offline_cash/stripe
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=8, default="CAD")
    received_at = models.DateTimeField()
    reference = models.CharField(max_length=200, blank=True)                  # bank ref / cash receipt / PayPal txn id
    documents = models.JSONField(default=dict, blank=True)                    # S3 URLs of proofs
    recorded_by = models.ForeignKey("accounts.User", null=True, blank=True, on_delete=models.SET_NULL)
    approved_by = models.ForeignKey("accounts.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    status = models.CharField(max_length=20, default="pending")               # pending/approved/rejected
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
# Social auth
class IdentityProvider(models.Model):
    key = models.CharField(max_length=50, unique=True)   # "google","microsoft","facebook"
    name = models.CharField(max_length=100)
    enabled = models.BooleanField(default=True)
    client_id = models.CharField(max_length=255, blank=True)
    secret = models.CharField(max_length=255, blank=True)
    settings = models.JSONField(default=dict, blank=True)  # scopes, prompt, etc.

