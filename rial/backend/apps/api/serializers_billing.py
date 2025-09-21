from rest_framework import serializers
from apps.billing.models import Plan, PlanPrice, PlanFeature

class PlanFeatureSer(serializers.ModelSerializer):
    class Meta:
        model = PlanFeature
        fields = ("key","value")

class PlanPriceSer(serializers.ModelSerializer):
    class Meta:
        model = PlanPrice
        fields = ("id","currency","unit_amount","interval","trial_days","is_active")

class PlanSer(serializers.ModelSerializer):
    prices = PlanPriceSer(many=True, read_only=True)
    features = PlanFeatureSer(many=True, read_only=True)
    class Meta:
        model = Plan
        fields = ("code","name","description","is_public","prices","features")
