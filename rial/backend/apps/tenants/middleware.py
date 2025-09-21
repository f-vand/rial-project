from django.http import HttpResponseBadRequest
from django.conf import settings
from django.utils.deprecation import MiddlewareMixin
from .models import Company

class CompanyScopeMiddleware(MiddlewareMixin):
    """
    Enforces tenant scoping via X-Company-ID header, with safe prefixes that bypass scoping:
      - /admin/, /static/, /media/        : framework & assets
      - /api/public/, /api/auth/, /api/health/ : public & auth endpoints
      - /api/billing/stripe/webhook/, /webhooks/: provider callbacks
    In DEBUG, if header is missing, auto-scope to DEV_COMPANY_ID (if set).
    """

    SAFE_PREFIXES = (
        "/admin/",
        "/static/", "/media/",
        "/api/public/", "/api/auth/", "/api/health/",
        "/api/billing/stripe/webhook/", "/webhooks/",
    )

    def __call__(self, request):
        path = request.path or ""

        # Always allow CORS preflight without tenant header
        if request.method == "OPTIONS":
            return self.get_response(request)

        # Bypass scoping for safe prefixes
        if any(path.startswith(p) for p in self.SAFE_PREFIXES):
            return self.get_response(request)

        # Resolve header key from settings (defaults to X-Company-ID)
        header_name = getattr(settings, "COMPANY_HEADER_KEY", "HTTP_X_COMPANY_ID")
        company_id = request.META.get(header_name)

        # In DEBUG, allow fallback to DEV_COMPANY_ID when header is missing
        if not company_id and getattr(settings, "DEBUG", False):
            dev_id = getattr(settings, "DEV_COMPANY_ID", None)
            if dev_id:
                company_id = str(dev_id)

        if not company_id:
            return HttpResponseBadRequest("Missing X-Company-ID header")

        company = Company.objects.filter(id=company_id).first()
        if company is None:
            return HttpResponseBadRequest("Invalid company")

        # Attach to request for downstream use
        request.company = company
        request.company_id = company.id

        return self.get_response(request)
