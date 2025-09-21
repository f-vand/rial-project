from django.views.decorators.csrf import csrf_exempt
from django.http import HttpResponse
from django.conf import settings
from django.utils import timezone
import stripe
from .models import CheckoutSession, Subscription

@csrf_exempt
def stripe_webhook(request):
    payload = request.body
    sig = request.META.get("HTTP_STRIPE_SIGNATURE")
    stripe.api_key = getattr(settings, "STRIPE_SECRET_KEY", "")
    endpoint_secret = getattr(settings, "STRIPE_WEBHOOK_SECRET", "")

    try:
        event = stripe.Webhook.construct_event(payload, sig, endpoint_secret)
    except Exception:
        return HttpResponse(status=400)

    if event["type"] == "checkout.session.completed":
        data = event["data"]["object"]
        sess_id = data.get("id")
        checkout = CheckoutSession.objects.filter(external_session_id=sess_id)\
                    .select_related("company","plan_price","provider").first()
        if checkout:
            checkout.status = "complete"
            checkout.completed_at = timezone.now()
            checkout.save(update_fields=["status","completed_at"])

            sub = Subscription.objects.filter(company=checkout.company).first()
            if sub:
                sub.status = "active"
                sub.external_subscription_id = data.get("subscription","")
                sub.external_customer_id = data.get("customer","")
                sub.current_period_start = timezone.now()
                sub.save(update_fields=["status","external_subscription_id",
                                        "external_customer_id","current_period_start"])
    return HttpResponse(status=200)
