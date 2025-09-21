from django.urls import path
from .views_public import stripe_webhook
urlpatterns = [ path("billing/stripe/webhook/", stripe_webhook) ]