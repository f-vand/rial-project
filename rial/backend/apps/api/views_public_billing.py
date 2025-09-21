from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings
from django.utils import timezone
from django.contrib.auth import get_user_model
from apps.tenants.models import Company
from apps.billing.models import (Plan, PlanPrice, Subscription, PaymentProvider,
                                 ProviderPriceMap, CheckoutSession, Invoice, Payment)

import stripe

User = get_user_model()
STRIPE_KEY = getattr(settings, "STRIPE_SECRET_KEY", None)

@api_view(["GET"])
@permission_classes([AllowAny])
def public_plans(request):
    qs = Plan.objects.filter(is_public=True, is_active=True).order_by("sort","code")\
         .prefetch_related("prices","features")
    from .serializers_billing import PlanSer
    return Response(PlanSer(qs, many=True).data)

@api_view(["POST"])
@permission_classes([AllowAny])
def public_signup(request):
    """
    Body: {email, password, company_name, plan_code, interval, currency, payment_method}
    payment_method in DB via PaymentProvider.key (e.g., "stripe","paypal","offline_wire","offline_cash")
    """
    data = request.data
    email = (data.get("email") or "").strip().lower()
    password = data.get("password")
    company_name = (data.get("company_name") or "").strip()
    plan_code = data.get("plan_code")
    interval = data.get("interval")       # "month" | "year"
    currency = (data.get("currency") or "CAD").upper()
    payment_method = data.get("payment_method")  # provider.key

    if not all([email, password, company_name, plan_code, interval, currency, payment_method]):
        return Response({"detail":"Missing fields"}, status=400)

    plan = Plan.objects.filter(code=plan_code, is_active=True).first()
    if not plan:
        return Response({"detail":"Plan not found"}, status=404)

    price = plan.prices.filter(is_active=True, interval=interval, currency=currency).first()
    if not price:
        return Response({"detail":"Price not available for interval/currency"}, status=400)

    provider = PaymentProvider.objects.filter(key=payment_method, enabled=True).first()
    if not provider:
        return Response({"detail":"Payment method unavailable"}, status=400)

    # Create tenant + admin user
    company = Company.objects.create(name=company_name)
    user = User.objects.create_user(username=email, email=email, password=password, company=company, is_staff=True)

    # Free price -> instant activate
    if price.unit_amount == 0:
        Subscription.objects.create(company=company, plan=plan, plan_price=price, status="active")
        return Response({"ok": True, "company_id": company.id}, status=201)

    # Paid paths:
    if provider.key == "stripe":
        if not STRIPE_KEY:
            return Response({"detail":"Stripe not configured"}, status=503)
        stripe.api_key = STRIPE_KEY
        mapping = ProviderPriceMap.objects.filter(provider=provider, plan_price=price, is_active=True).first()
        if not mapping:
            return Response({"detail":"Stripe price mapping missing"}, status=500)

        session = stripe.checkout.Session.create(
            mode="subscription",
            line_items=[{"price": mapping.external_price_id, "quantity": 1}],
            success_url=f"{settings.FRONTEND_URL}/signup/success?c={company.id}",
            cancel_url=f"{settings.FRONTEND_URL}/signup/cancel?c={company.id}",
            metadata={"company_id": str(company.id), "plan_price_id": str(price.id)},
        )
        CheckoutSession.objects.create(
            company=company, plan_price=price, provider=provider,
            external_session_id=session["id"], status="open", metadata={"email": email}
        )
        Subscription.objects.create(company=company, plan=plan, plan_price=price, status="incomplete", provider=provider)
        return Response({"checkout_url": session.url, "company_id": company.id}, status=201)

    if provider.key == "paypal":
        # Same idea: create PayPal order via SDK, store CheckoutSession, return approval link.
        # Mapping would look up ProviderPriceMap for PayPal.
        return Response({"detail":"PayPal integration stub – add SDK + mapping"}, status=501)

    # Offline wire or cash => issue Invoice; wait for Payment (maker-checker) then activate
    if provider.key in ("offline_wire","offline_cash"):
        inv_no = f"RIAL-{timezone.now():%Y%m%d%H%M%S}-{company.id}"
        invoice = Invoice.objects.create(
            company=company, plan_price=price, provider=provider,
            number=inv_no, amount=price.unit_amount, currency=price.currency,
            due_at=timezone.now() + timezone.timedelta(days=14),
            status="open",
            metadata={"instructions": provider.metadata.get("instructions", "")}
        )
        Subscription.objects.create(company=company, plan=plan, plan_price=price, status="incomplete", provider=provider)
        return Response({
            "invoice_number": invoice.number,
            "amount": invoice.amount,
            "currency": invoice.currency,
            "payment_instructions": invoice.metadata.get("instructions", "")
        }, status=201)

    return Response({"detail":"Unsupported provider"}, status=400)
