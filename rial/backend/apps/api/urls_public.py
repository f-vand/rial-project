from django.urls import path
from .views_public_billing import public_plans, public_signup
from .views import health

urlpatterns = [
    path("health/", health, name="public-health"),
    path("plans/", public_plans, name="public-plans"),
    path("signup/", public_signup, name="public-signup"),
]
