from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework import status
from rest_framework.permissions import AllowAny
from apps.codesets.utils import get_codeset_values

@api_view(["GET"])
@permission_classes([AllowAny])  # make it protected if you expose tenant-sensitive sets
def codeset_values(request, codeset_key: str):
    """
    Returns effective values for a codeset (global + tenant overrides).
    If your middleware sets request.company, we derive company_id from it.
    """
    company = getattr(request, "company", None)
    company_id = getattr(company, "id", None)

    rows = get_codeset_values(codeset_key, company_id=company_id, active_only=True)
    if not rows:
        return Response(
            {"codeset": codeset_key, "values": [], "detail": "codeset not found or no values"},
            status=status.HTTP_200_OK
        )
    return Response(
        {"codeset": codeset_key, "values": [{"value": r.value, "label": r.label} for r in rows]},
        status=status.HTTP_200_OK
    )


@api_view(["GET"])
def health(request):
    company = getattr(request, "company", None)
    return Response({"status": "ok", "company": getattr(company, "id", None)})
