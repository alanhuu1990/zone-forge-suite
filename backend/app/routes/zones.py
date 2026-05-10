"""Zone listing, scanning, and ad-hoc add endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.exceptions import ApiError
from app.logging_config import get_logger
from app.models.schemas import AddZoneRequest, ScanRequest, ScanResponse, Zone
from app.services import zones as zones_service

router = APIRouter(tags=["zones"])
_log = get_logger(__name__)


# Sync handlers: zones_service.load_zone_records / scan_directory /
# add_zone_by_path all perform synchronous filesystem I/O. Declaring these
# as plain `def` lets FastAPI run them in its threadpool instead of
# blocking the event loop on disk reads or directory walks.
@router.get("/zones", response_model=list[Zone])
def list_zones() -> list[Zone]:
    try:
        records = zones_service.load_zone_records()
    except FileNotFoundError as exc:
        _log.warning("manifest_missing err=%s", exc)
        raise ApiError(
            500,
            code="MANIFEST_NOT_FOUND",
            detail=str(exc),
        ) from exc
    except Exception as exc:
        _log.exception("zones_list_failed")
        raise ApiError(
            500,
            code="MANIFEST_ERROR",
            detail=str(exc),
        ) from exc

    return [
        Zone(id=z.id, name=z.name, path=z.path_display)
        for z in records
    ]


@router.post("/zones/scan", response_model=ScanResponse)
def scan_zones(body: ScanRequest) -> ScanResponse:
    """Scan a directory for `.itm` files and register them as zones."""
    try:
        result = zones_service.scan_directory(body.directory, body.recursive)
    except FileNotFoundError as exc:
        raise ApiError(
            400,
            code="DIRECTORY_NOT_FOUND",
            detail=str(exc),
        ) from exc
    except Exception as exc:
        _log.exception("zone_scan_failed dir=%s", body.directory)
        raise ApiError(
            500,
            code="SCAN_ERROR",
            detail=str(exc),
        ) from exc

    return ScanResponse(
        added=[Zone(id=z.id, name=z.name, path=z.path_display) for z in result.added],
        skipped=result.skipped,
    )


@router.post("/zones/add", response_model=Zone)
def add_zone(body: AddZoneRequest) -> Zone:
    """Add a single `.itm` file as a zone by its absolute path."""
    try:
        rec = zones_service.add_zone_by_path(body.path)
    except FileNotFoundError as exc:
        raise ApiError(
            400,
            code="ITM_NOT_FOUND",
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise ApiError(
            400,
            code="INVALID_ITM_PATH",
            detail=str(exc),
        ) from exc
    except PermissionError as exc:
        raise ApiError(
            403,
            code="OUTSIDE_ASSETS_ROOT",
            detail=str(exc),
        ) from exc
    except Exception as exc:
        _log.exception("zone_add_failed path=%s", body.path)
        raise ApiError(
            500,
            code="ADD_ZONE_ERROR",
            detail=str(exc),
        ) from exc

    return Zone(id=rec.id, name=rec.name, path=rec.path_display)
