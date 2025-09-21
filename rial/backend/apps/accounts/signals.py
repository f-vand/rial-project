from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.sites.models import Site
from allauth.socialaccount.models import SocialApp
from apps.billing.models import IdentityProvider  # adjust if you placed it elsewhere

@receiver(post_save, sender=IdentityProvider)
def sync_provider_to_allauth(sender, instance, **kwargs):
    app, _ = SocialApp.objects.get_or_create(provider=instance.key, name=instance.name)
    app.client_id = instance.client_id
    app.secret = instance.secret
    app.save()
    app.sites.set([Site.objects.get_current()])
