from django.db import models

class CodeSet(models.Model):
    key = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=200)
    tenant_extendable = models.BooleanField(default=False)

    def __str__(self):
        return self.key


class CodeValue(models.Model):
    codeset = models.ForeignKey(
        CodeSet,
        on_delete=models.CASCADE,
        related_name="values"          # ← convenient reverse lookup
    )
    value = models.CharField(max_length=120)  # the machine value (unique within codeset+company)
    label = models.CharField(max_length=240)  # human-facing text
    is_active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)
    company = models.ForeignKey(
        "tenants.Company",
        null=True, blank=True,
        on_delete=models.CASCADE
    )

    class Meta:
        unique_together = ("codeset", "value", "company")
        indexes = [                     # ← fast lookups/filtering
            models.Index(fields=["codeset", "company", "is_active"]),
            models.Index(fields=["codeset", "sort_order"]),
        ]

    def __str__(self):
        scope = f"tenant:{self.company_id}" if self.company_id else "global"
        return f"{self.codeset.key}:{self.value} ({scope})"
