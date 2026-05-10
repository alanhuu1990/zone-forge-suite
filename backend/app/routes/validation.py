"""POST /api/v1/zones/{zone_id}/validation."""

from __future__ import annotations

from fastapi import APIRouter, Body

from app.exceptions import ApiError
from app.logging_config import get_logger
from app.models.schemas import ValidationReport, ValidationRequest
from app.services import itm_csv
from app.services import validation as validation_engine
from app.services import zones as zones_service

router = APIRouter(tags=["validation"])
_log = get_logger(__name__)


# Sync handler: itm_csv.load_all_items() does blocking file I/O, so let
# FastAPI offload this route to its threadpool instead of blocking the
# event loop on path.read_text().
@router.post("/zones/{zone_id}/validation", response_model=ValidationReport)
def validate_zone(
    zone_id: str,
    body: ValidationRequest | None = Body(default=None),
) -> ValidationReport:
    z = zones_service.get_zone_record(zone_id)
    if z is None:
        raise ApiError(
            404,
            code="ZONE_NOT_FOUND",
            detail=f"Unknown zone: {zone_id}",
            zone_id=zone_id,
        )

    try:
        items = itm_csv.load_all_items(z.itm_path)
    except OSError as exc:
        _log.warning("validation_read_failed zone=%s err=%s", zone_id, exc)
        raise ApiError(
            500,
            code="IO_ERROR",
            detail=str(exc),
            zone_id=zone_id,
        ) from exc

    kinds_filter = body.kinds if body and body.kinds else None
    if kinds_filter:
        allow = set(kinds_filter)
        items = [i for i in items if i.kind in allow]

    findings = validation_engine.run_validation(items)
    return ValidationReport(findings=findings)
