from django.core.management.base import BaseCommand
from apps.tenants.models import Company

class Command(BaseCommand):
    help = "Seed a default Company(id=1, name='Dev Co') for local development."

    def handle(self, *args, **options):
        obj, created = Company.objects.get_or_create(
            id=1,
            defaults={"name": "Dev Co"},
        )
        if created:
            self.stdout.write(self.style.SUCCESS("Created Company id=1 (Dev Co)"))
        else:
            self.stdout.write(self.style.WARNING("Company id=1 already exists"))
