from django.core.management.base import BaseCommand
from django.db import transaction
from apps.codesets.models import CodeSet, CodeValue

class Command(BaseCommand):
    help = "Seed common CodeSets/CodeValues (global only). Safe to re-run."

    @transaction.atomic
    def handle(self, *args, **kwargs):
        # subscription.feature_type (int/bool/text/json)
        cs, _ = CodeSet.objects.get_or_create(key="subscription.feature_type", defaults={
            "name": "Subscription Feature Types", "tenant_extendable": False
        })
        for i, (val, lab) in enumerate([
            ("int", "Integer"),
            ("bool", "Boolean"),
            ("text", "Text"),
            ("json", "JSON"),
        ]):
            CodeValue.objects.get_or_create(codeset=cs, value=val, company=None,
                                            defaults={"label": lab, "sort_order": i})

        # billing.interval
        cs, _ = CodeSet.objects.get_or_create(key="billing.interval", defaults={
            "name": "Billing Intervals", "tenant_extendable": False
        })
        for i, (val, lab) in enumerate([("month","Monthly"), ("year","Yearly")]):
            CodeValue.objects.get_or_create(codeset=cs, value=val, company=None,
                                            defaults={"label": lab, "sort_order": i})

        # currency (add more later)
        cs, _ = CodeSet.objects.get_or_create(key="currency", defaults={
            "name": "Currencies", "tenant_extendable": False
        })
        for i, (val, lab) in enumerate([("CAD","Canadian Dollar"), ("USD","US Dollar")]):
            CodeValue.objects.get_or_create(codeset=cs, value=val, company=None,
                                            defaults={"label": lab, "sort_order": i})

        # kyc.document_type (tenants can extend)
        cs, _ = CodeSet.objects.get_or_create(key="kyc.document_type", defaults={
            "name": "KYC Document Types", "tenant_extendable": True
        })
        base_docs = [("passport","Passport"), ("dl","Driver's Licence"), ("nid","National ID")]
        for i, (val, lab) in enumerate(base_docs):
            CodeValue.objects.get_or_create(codeset=cs, value=val, company=None,
                                            defaults={"label": lab, "sort_order": i})

        self.stdout.write(self.style.SUCCESS("✅ seed_codesets complete."))
