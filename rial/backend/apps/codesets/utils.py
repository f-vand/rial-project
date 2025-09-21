from typing import Iterable, Optional
from .models import CodeSet, CodeValue

def get_codeset_values(
    codeset_key: str,
    company_id: Optional[int] = None,
    active_only: bool = True
) -> Iterable[CodeValue]:
    """
    Returns the effective list for a codeset:
    - Start with global (company is NULL)
    - If company_id provided, overlay tenant-specific rows (same 'value' overrides global)
    - Sorted by sort_order, then value
    """
    try:
        cs = CodeSet.objects.get(key=codeset_key)
    except CodeSet.DoesNotExist:
        return []

    base_qs = CodeValue.objects.filter(codeset=cs)
    if active_only:
        base_qs = base_qs.filter(is_active=True)

    globals = list(base_qs.filter(company__isnull=True))
    if not company_id:
        return sorted(globals, key=lambda x: (x.sort_order, x.value))

    tenants = list(base_qs.filter(company_id=company_id))
    overlay = {cv.value: cv for cv in globals}
    for cv in tenants:
        overlay[cv.value] = cv  # tenant override replaces global for same 'value'

    return sorted(overlay.values(), key=lambda x: (x.sort_order, x.value))
