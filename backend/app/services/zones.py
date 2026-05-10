"""Zone manifest loading (YAML) with safe path resolution and dynamic zone discovery."""

from __future__ import annotations

import hashlib
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml


def manifest_path() -> Path:
    raw = os.environ.get("ZONE_FORGE_MANIFEST", "zone-forge-manifest.yaml")
    return Path(raw).expanduser().resolve()


@dataclass(frozen=True)
class ZoneRecord:
    id: str
    name: str
    itm_path: Path
    """Resolved absolute path to the primary `.itm` file."""

    path_display: str
    """String shown to operators (matches Zone.path in API)."""


# ---------------------------------------------------------------------------
# Dynamic (runtime-added) zones — not persisted across restarts
# ---------------------------------------------------------------------------
_dynamic_zones: list[ZoneRecord] = []


def _make_zone_id(itm: Path) -> str:
    """Deterministic short id derived from the resolved path."""
    digest = hashlib.sha256(str(itm).encode()).hexdigest()[:8]
    return f"{itm.stem}-{digest}"


def _enforce_assets_root(p: Path) -> Path:
    """Reject paths outside ZONE_ASSETS_ROOT when the sandbox is configured.

    Mirrors the manifest-side check in `_resolve_itm_path()` so dynamic
    add/scan endpoints can't escape the same sandbox.
    """
    root_raw = os.environ.get("ZONE_ASSETS_ROOT")
    if not root_raw:
        return p
    root = Path(root_raw).resolve()
    try:
        p.relative_to(root)
    except ValueError as exc:
        raise PermissionError(
            f"ITM path must live under ZONE_ASSETS_ROOT ({root}): {p}"
        ) from exc
    return p


def add_zone_by_path(itm_path: str) -> ZoneRecord:
    """Add a single `.itm` file as a dynamic zone. Deduplicates by resolved path."""
    p = _enforce_assets_root(Path(itm_path).resolve())
    if not p.is_file():
        raise FileNotFoundError(f"ITM file not found: {p}")
    if p.suffix.lower() != ".itm":
        raise ValueError(f"Not an .itm file: {p}")

    # Deduplicate against manifest + existing dynamic zones
    for existing in _dynamic_zones:
        if existing.itm_path == p:
            return existing
    try:
        for mz in _load_manifest_zones():
            if mz.itm_path == p:
                return mz
    except FileNotFoundError:
        # Manifest may legitimately be absent in dynamic-only setups.
        # Other failures (YAML parse errors, sandbox violations) must
        # propagate so misconfiguration is surfaced.
        pass

    zid = _make_zone_id(p)
    name = f"{p.parent.name}/{p.stem}" if p.parent.name else p.stem
    rec = ZoneRecord(id=zid, name=name, itm_path=p, path_display=str(p))
    _dynamic_zones.append(rec)
    return rec


@dataclass(frozen=True)
class ScanResult:
    """Return value for `scan_directory()` — counts are scoped to this scan."""

    added: list[ZoneRecord]
    skipped: int
    """Number of .itm files in the scanned tree that were NOT newly added
    (already-known dynamic zone, manifest entry, or rejected for any reason)."""


def scan_directory(directory: str, recursive: bool = True) -> ScanResult:
    """Walk *directory* for `.itm` files, register each as a dynamic zone.

    Returns the newly added records plus a count of files that were skipped
    in this scan only — not derived from global state, so concurrent or
    earlier additions don't inflate the number.
    """
    d = Path(directory).resolve()
    if not d.is_dir():
        raise FileNotFoundError(f"Directory not found: {d}")

    known_before = {r.itm_path for r in _dynamic_zones}
    pattern = "**/*.itm" if recursive else "*.itm"
    seen = 0
    for itm_file in sorted(d.glob(pattern)):
        if not itm_file.is_file():
            continue
        seen += 1
        try:
            add_zone_by_path(str(itm_file))
        except (ValueError, FileNotFoundError, PermissionError):
            continue  # skip non-.itm, broken symlinks, sandbox-rejected

    added = [r for r in _dynamic_zones if r.itm_path not in known_before]
    return ScanResult(added=added, skipped=seen - len(added))


def clear_dynamic_zones() -> None:
    """Reset dynamic zones (useful for tests)."""
    _dynamic_zones.clear()


# ---------------------------------------------------------------------------
# Manifest loading
# ---------------------------------------------------------------------------

def _resolve_itm_path(manifest_file: Path, itm: str) -> Path:
    p = Path(itm)
    if not p.is_absolute():
        p = (manifest_file.parent / p).resolve()
    else:
        p = p.resolve()
    root_raw = os.environ.get("ZONE_ASSETS_ROOT")
    if root_raw:
        root = Path(root_raw).resolve()
        try:
            p.relative_to(root)
        except ValueError as exc:
            raise PermissionError(f"ITM path must live under ZONE_ASSETS_ROOT ({root}): {p}") from exc
    return p


def _load_manifest_zones() -> list[ZoneRecord]:
    """Load zones from the YAML manifest only (no dynamic zones)."""
    mp = manifest_path()
    if not mp.is_file():
        raise FileNotFoundError(f"Manifest not found: {mp}")
    data: dict[str, Any] = yaml.safe_load(mp.read_text(encoding="utf-8")) or {}
    entries = data.get("zones")
    if entries is None:
        entries = data.get("Zones")
    if not entries:
        return []
    out: list[ZoneRecord] = []
    for z in entries:
        zid = str(z["id"])
        name = str(z["name"])
        itm = z.get("itm") or z.get("path")
        if not itm:
            raise ValueError(f"Zone {zid!r} missing 'itm' path")
        resolved = _resolve_itm_path(mp, str(itm))
        if not resolved.is_file():
            raise FileNotFoundError(f"ITM file for zone {zid!r} not found: {resolved}")
        out.append(
            ZoneRecord(
                id=zid,
                name=name,
                itm_path=resolved,
                path_display=str(resolved),
            )
        )
    return out


def load_zone_records() -> list[ZoneRecord]:
    """Return manifest zones + dynamic zones, deduplicated by resolved path."""
    try:
        manifest = _load_manifest_zones()
    except FileNotFoundError:
        manifest = []

    seen_paths = {r.itm_path for r in manifest}
    combined = list(manifest)
    for dz in _dynamic_zones:
        if dz.itm_path not in seen_paths:
            combined.append(dz)
            seen_paths.add(dz.itm_path)
    return combined


def get_zone_record(zone_id: str) -> ZoneRecord | None:
    for z in load_zone_records():
        if z.id == zone_id:
            return z
    return None
