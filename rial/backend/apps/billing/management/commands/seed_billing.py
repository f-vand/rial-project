from django.core.management.base import BaseCommand
from apps.billing.models import (PaymentProvider, Plan, PlanPrice, PlanFeature, ProviderPriceMap)

class Command(BaseCommand):
    help = "Seed plans/providers in a table-driven way."

    def handle(self, *args, **opts):
        stripe, _ = PaymentProvider.objects.get_or_create(key="stripe", defaults={"name":"Stripe","enabled":False})
        paypal, _ = PaymentProvider.objects.get_or_create(key="paypal", defaults={"name":"PayPal","enabled":False})
        wire, _   = PaymentProvider.objects.get_or_create(key="offline_wire", defaults={"name":"Wire Transfer","enabled":True,"metadata":{"instructions":"Send to IBAN XX... include invoice number."}})
        cash, _   = PaymentProvider.objects.get_or_create(key="offline_cash", defaults={"name":"Cash","enabled":True,"metadata":{"instructions":"Pay at our office. Bring invoice number."}})

        free, _ = Plan.objects.get_or_create(code="free", defaults={"name":"Free","description":"Starter","sort":10})
        pro, _  = Plan.objects.get_or_create(code="pro",  defaults={"name":"Pro","description":"Pro features","sort":20})

        p0m, _ = PlanPrice.objects.get_or_create(plan=free, currency="CAD", interval="month", defaults={"unit_amount":0})
        p1m, _ = PlanPrice.objects.get_or_create(plan=pro,  currency="CAD", interval="month", defaults={"unit_amount":9900, "trial_days":14})
        p1y, _ = PlanPrice.objects.get_or_create(plan=pro,  currency="CAD", interval="year",  defaults={"unit_amount":99900})

        PlanFeature.objects.get_or_create(plan=free, key="users.max", defaults={"value":"3"})
        PlanFeature.objects.get_or_create(plan=free, key="reports.auto", defaults={"value":"false"})
        PlanFeature.objects.get_or_create(plan=pro,  key="users.max", defaults={"value":"25"})
        PlanFeature.objects.get_or_create(plan=pro,  key="reports.auto", defaults={"value":"true"})

        self.stdout.write(self.style.SUCCESS("Seeded providers, plans, prices, features."))
        self.stdout.write(self.style.WARNING("Add ProviderPriceMap rows in admin for Stripe/PayPal once you have external price IDs."))
