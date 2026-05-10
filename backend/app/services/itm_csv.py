"""Parse and serialize Infantry `.itm` CSV rows."""

from __future__ import annotations

import csv
import io
import os
import tempfile
from pathlib import Path

from app.models.schemas import ItemRow, PatchItemInput


def parse_line_to_cells(line: str) -> list[str] | None:
    raw = line.rstrip("\n\r")
    if not raw.strip():
        return None
    return next(csv.reader([raw]))


def cells_to_item_row(line_number: int, cells: list[str]) -> ItemRow:
    if len(cells) < 7:
        raise ValueError(f"Row has fewer than 7 columns (got {len(cells)})")
    kind = int(cells[0])
    schema_version = cells[1]
    item_id = int(cells[2])
    name = cells[3]
    category = cells[4]
    macro = cells[5]
    description = cells[6]
    raw_fields = list(cells)
    tags = _tags_for_kind(kind)
    return ItemRow(
        line_number=line_number,
        kind=kind,
        schema_version=schema_version,
        item_id=item_id,
        name=name,
        category=category,
        macro=macro,
        description=description,
        raw_fields=raw_fields,
        tags=tags,
    )


def _tags_for_kind(kind: int) -> list[str] | None:
    tag_map = {4: "ammo", 6: "weapon", 7: "vehicle", 13: "armor"}
    if kind in tag_map:
        return [tag_map[kind]]
    return None


def read_physical_lines(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8-sig", errors="replace")
    if text.endswith("\n"):
        text = text[:-1]
    return text.split("\n") if text else []


def format_row(cells: list[str]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL, lineterminator="")
    writer.writerow(cells)
    return buf.getvalue().rstrip("\r\n")


def load_all_items(path: Path) -> list[ItemRow]:
    lines = read_physical_lines(path)
    out: list[ItemRow] = []
    for i, line in enumerate(lines, start=1):
        cells = parse_line_to_cells(line)
        if cells is None:
            continue
        out.append(cells_to_item_row(i, cells))
    return out


def get_item_at_line(path: Path, line_number: int) -> ItemRow | None:
    lines = read_physical_lines(path)
    idx = line_number - 1
    if idx < 0 or idx >= len(lines):
        return None
    cells = parse_line_to_cells(lines[idx])
    if cells is None:
        return None
    return cells_to_item_row(line_number, cells)


def validate_row_cells(cells: list[str]) -> None:
    if len(cells) < 7:
        raise ValueError("Row must have at least 7 columns")
    int(cells[0])
    int(cells[2])


def apply_patch(cells: list[str], patch: PatchItemInput) -> list[str]:
    row = list(cells)
    if len(row) < 7:
        raise ValueError("Cannot patch short row")
    if patch.overrides:
        o = patch.overrides
        if o.name is not None:
            row[3] = o.name
        if o.category is not None:
            row[4] = o.category
        if o.macro is not None:
            row[5] = o.macro
        if o.description is not None:
            row[6] = o.description
    if patch.raw_fields is not None:
        row = list(patch.raw_fields)
    validate_row_cells(row)
    return row


def replace_line_and_save(path: Path, line_number: int, new_cells: list[str]) -> None:
    lines = read_physical_lines(path)
    idx = line_number - 1
    if idx < 0 or idx >= len(lines):
        raise ValueError("Line out of range")
    lines[idx] = format_row(new_cells)
    write_lines_atomic(path, lines)


def write_lines_atomic(path: Path, lines: list[str]) -> None:
    body = "\n".join(lines)
    if body:
        body += "\n"
    parent = path.parent
    fd, tmp_name = tempfile.mkstemp(prefix=path.name, suffix=".tmp", dir=parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as tmp:
            tmp.write(body)
        os.replace(tmp_name, path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise
