"""Validation rules aligned with zone-forge-suite/src/routes/items.validate.tsx."""

from __future__ import annotations

import math
from collections import Counter

from app.models.schemas import ItemRow, ValidationFinding


def run_validation(items: list[ItemRow]) -> list[ValidationFinding]:
    findings: list[ValidationFinding] = []
    id_counts = Counter(i.item_id for i in items)

    for it in items:
        if not it.name.strip():
            findings.append(
                ValidationFinding(
                    severity="error",
                    line_number=it.line_number,
                    item_id=it.item_id,
                    name=it.name,
                    rule="name.empty",
                    message="Item has no name.",
                )
            )
        if id_counts[it.item_id] > 1:
            findings.append(
                ValidationFinding(
                    severity="warn",
                    line_number=it.line_number,
                    item_id=it.item_id,
                    name=it.name,
                    rule="itemId.duplicate",
                    message=(
                        f"Duplicate itemId {it.item_id} appears {id_counts[it.item_id]} times."
                    ),
                )
            )
        for idx, v in enumerate(it.raw_fields):
            try:
                n = float(v)
            except ValueError:
                continue
            # Mirror client-side Number.isFinite() check so 'Infinity'/'NaN'
            # tokens don't trigger spurious magnitude warnings on the server.
            if not math.isfinite(n):
                continue
            if abs(n) > 1e7:
                findings.append(
                    ValidationFinding(
                        severity="warn",
                        line_number=it.line_number,
                        item_id=it.item_id,
                        name=it.name,
                        rule="field.suspiciousMagnitude",
                        message=f"Column {idx} = {v} (suspiciously large)",
                        column=idx,
                    )
                )
        if not it.description.strip():
            findings.append(
                ValidationFinding(
                    severity="info",
                    line_number=it.line_number,
                    item_id=it.item_id,
                    name=it.name,
                    rule="description.empty",
                    message="Description is blank.",
                )
            )
    return findings
