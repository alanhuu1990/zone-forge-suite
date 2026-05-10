"""Item read/update routes."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.exceptions import ApiError
from app.logging_config import get_logger
from app.models.schemas import ItemRow, PagedItems, PatchItemInput
from app.services import itm_csv
from app.services import zones as zones_service

router = APIRouter(tags=["items"])
_log = get_logger(__name__)


def _zone_or_error(zone_id: str):
    z = zones_service.get_zone_record(zone_id)
    if z is None:
        raise ApiError(
            404,
            code="ZONE_NOT_FOUND",
            detail=f"Unknown zone: {zone_id}",
            zone_id=zone_id,
        )
    return z


# All item handlers are sync because itm_csv does blocking file I/O;
# FastAPI runs `def` routes in its threadpool.
@router.get("/zones/{zone_id}/items", response_model=PagedItems)
def list_items(
    zone_id: str,
    kind: list[int] | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10000, ge=1, alias="pageSize"),
) -> PagedItems:
    z = _zone_or_error(zone_id)
    try:
        items = itm_csv.load_all_items(z.itm_path)
    except OSError as exc:
        _log.warning("items_read_failed zone=%s err=%s", zone_id, exc)
        raise ApiError(
            500,
            code="IO_ERROR",
            detail=str(exc),
            zone_id=zone_id,
        ) from exc

    if kind:
        kinds_set = set(kind)
        items = [i for i in items if i.kind in kinds_set]

    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    page_items = items[start:end]

    return PagedItems(
        items=page_items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/zones/{zone_id}/items/{line_number}", response_model=ItemRow)
def get_item(zone_id: str, line_number: int) -> ItemRow:
    z = _zone_or_error(zone_id)
    try:
        item = itm_csv.get_item_at_line(z.itm_path, line_number)
    except OSError as exc:
        _log.warning(
            "item_read_failed zone=%s line=%s err=%s",
            zone_id,
            line_number,
            exc,
        )
        raise ApiError(
            500,
            code="IO_ERROR",
            detail=str(exc),
            zone_id=zone_id,
            line_number=line_number,
        ) from exc

    if item is None:
        raise ApiError(
            404,
            code="ITEM_NOT_FOUND",
            detail=f"No item data at line {line_number}",
            zone_id=zone_id,
            line_number=line_number,
        )
    return item


@router.patch("/zones/{zone_id}/items/{line_number}", response_model=ItemRow)
def patch_item(
    zone_id: str,
    line_number: int,
    body: PatchItemInput,
) -> ItemRow:
    z = _zone_or_error(zone_id)
    if body.raw_fields is None and body.overrides is None:
        raise ApiError(
            422,
            code="EMPTY_PATCH",
            detail="Provide rawFields and/or overrides",
            zone_id=zone_id,
            line_number=line_number,
        )

    try:
        lines = itm_csv.read_physical_lines(z.itm_path)
    except OSError as exc:
        _log.warning(
            "patch_read_failed zone=%s line=%s err=%s",
            zone_id,
            line_number,
            exc,
        )
        raise ApiError(
            500,
            code="IO_ERROR",
            detail=str(exc),
            zone_id=zone_id,
            line_number=line_number,
        ) from exc
    idx = line_number - 1
    if idx < 0 or idx >= len(lines):
        raise ApiError(
            404,
            code="ITEM_NOT_FOUND",
            detail=f"No line {line_number} in file",
            zone_id=zone_id,
            line_number=line_number,
        )

    cells = itm_csv.parse_line_to_cells(lines[idx])
    if cells is None:
        raise ApiError(
            404,
            code="ITEM_NOT_FOUND",
            detail=f"Line {line_number} is blank",
            zone_id=zone_id,
            line_number=line_number,
        )

    try:
        merged = itm_csv.apply_patch(cells, body)
    except ValueError as exc:
        _log.info(
            "patch_validation_failed zone=%s line=%s err=%s",
            zone_id,
            line_number,
            exc,
        )
        raise ApiError(
            422,
            code="VALIDATION_FAILED",
            detail=str(exc),
            zone_id=zone_id,
            line_number=line_number,
        ) from exc

    try:
        itm_csv.replace_line_and_save(z.itm_path, line_number, merged)
    except OSError as exc:
        _log.exception(
            "patch_io_failed zone=%s line=%s",
            zone_id,
            line_number,
        )
        raise ApiError(
            500,
            code="IO_ERROR",
            detail=str(exc),
            zone_id=zone_id,
            line_number=line_number,
        ) from exc

    try:
        out = itm_csv.get_item_at_line(z.itm_path, line_number)
    except OSError as exc:
        _log.exception(
            "patch_read_after_write_failed zone=%s line=%s",
            zone_id,
            line_number,
        )
        raise ApiError(
            500,
            code="IO_ERROR",
            detail=str(exc),
            zone_id=zone_id,
            line_number=line_number,
        ) from exc
    if out is None:
        raise ApiError(
            500,
            code="READ_AFTER_WRITE_FAILED",
            detail="Could not read item after save",
            zone_id=zone_id,
            line_number=line_number,
        )
    return out
