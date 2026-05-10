"""Pydantic models aligned with zone-forge-suite/src/lib/api/types.ts and OpenAPI contract."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

Severity = Literal["error", "warn", "info"]


class Zone(BaseModel):
    """Matches Zone in types.ts."""

    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    path: str


class ItemRow(BaseModel):
    """Matches ItemRow in types.ts (camelCase JSON)."""

    model_config = ConfigDict(populate_by_name=True)

    line_number: int = Field(alias="lineNumber")
    kind: int
    schema_version: str = Field(alias="schemaVersion")
    item_id: int = Field(alias="itemId")
    name: str
    category: str
    macro: str
    description: str
    raw_fields: list[str] = Field(alias="rawFields")
    tags: Optional[list[str]] = None


class PagedItems(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    items: list[ItemRow]
    total: int
    page: int
    page_size: int = Field(alias="pageSize")


class ItemOverrides(BaseModel):
    """Partial logical fields for PATCH."""

    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    name: Optional[str] = None
    category: Optional[str] = None
    macro: Optional[str] = None
    description: Optional[str] = None


class PatchItemInput(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    raw_fields: Optional[list[str]] = Field(None, alias="rawFields")
    overrides: Optional[ItemOverrides] = None


class ErrorResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    detail: str
    code: str
    zone_id: Optional[str] = Field(None, serialization_alias="zoneId")
    line_number: Optional[int] = Field(None, serialization_alias="lineNumber")


class ValidationFinding(BaseModel):
    """CamelCase JSON for console parity."""

    model_config = ConfigDict(populate_by_name=True)

    severity: Severity
    line_number: int = Field(alias="lineNumber")
    item_id: int = Field(alias="itemId")
    name: str
    rule: str
    message: str
    column: Optional[int] = None


class ValidationReport(BaseModel):
    findings: list[ValidationFinding]


class ValidationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kinds: Optional[list[int]] = None


class ScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    directory: str
    recursive: bool = True


class AddZoneRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    path: str


class ScanResponse(BaseModel):
    added: list[Zone]
    skipped: int
