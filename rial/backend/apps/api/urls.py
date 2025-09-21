from django.urls import path
from .views import codeset_values, health

urlpatterns = [
    path("health/", health),
    path("codesets/<str:codeset_key>/values/", codeset_values, name="codeset-values"),
]