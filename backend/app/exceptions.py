"""Application errors mapped to HTTP JSON bodies."""

from __future__ import annotations

from app.models.schemas import ErrorResponse


class ApiError(Exception):
    """Maps to JSON ErrorResponse with HTTP status."""

    def __init__(
        self,
        status_code: int,
        *,
        code: str,
        detail: str,
        zone_id: str | None = None,
        line_number: int | None = None,
    ) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.body = ErrorResponse(
            detail=detail,
            code=code,
            zone_id=zone_id,
            line_number=line_number,
        )
