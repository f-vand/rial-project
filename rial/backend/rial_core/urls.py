# backend/rial_core/urls.py
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    # Admin
    path("admin/", admin.site.urls),

    # API schema & docs
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema")),

    # Auth (JWT via dj-rest-auth + allauth)
    path("api/auth/", include("dj_rest_auth.urls")),
    path("api/auth/registration/", include("dj_rest_auth.registration.urls")),
    path("api/public/social/", include("allauth.socialaccount.urls")),

    # Public endpoints (no X-Company-ID required; whitelisted in middleware)
    path("api/public/", include("apps.api.urls_public")),   # e.g., plans, signup, health

    # Billing/webhooks (also whitelisted in middleware)
    path("api/billing/", include("apps.billing.urls")),     # e.g., stripe/webhook

    # Versioned tenant APIs (require X-Company-ID)
    path("api/v1/", include("apps.api.urls")),
]
