"""Smoke tests for manifest + zone/item APIs."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def sample_itm(tmp_path: Path) -> Path:
    tail = ",".join(["0"] * 80)
    line = (
        f'6,v57,42,"Smoke Gun","Primary","","Smoke test description",{tail}\n'
    )
    p = tmp_path / "sample.itm"
    p.write_text(line, encoding="utf-8")
    return p


@pytest.fixture
def client(tmp_path: Path, sample_itm: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    manifest = tmp_path / "manifest.yaml"
    manifest.write_text(
        "zones:\n"
        f'  - id: smoke\n    name: Smoke Zone\n    itm: "{sample_itm.resolve().as_posix()}"\n',
        encoding="utf-8",
    )
    monkeypatch.setenv("ZONE_FORGE_MANIFEST", str(manifest.resolve()))
    from app.main import app

    return TestClient(app)


def test_list_zones(client: TestClient) -> None:
    r = client.get("/api/v1/zones")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1
    assert data[0]["id"] == "smoke"
    assert data[0]["name"] == "Smoke Zone"


def test_root_serves_console_when_frontend_assets_exist(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    assets = tmp_path / "dist" / "client" / "assets"
    assets.mkdir(parents=True)
    (assets / "index-test.js").write_text("hydrateRoot(document, null)", encoding="utf-8")
    (assets / "styles-test.css").write_text("body {}", encoding="utf-8")

    from app import main

    monkeypatch.setattr(main, "FRONTEND_DIST", tmp_path / "dist" / "client")
    monkeypatch.setattr(main, "FRONTEND_ASSETS", assets)

    test_client = TestClient(main.create_app())
    r = test_client.get("/")
    assert r.status_code == 200
    assert "Infantry Developer Console" in r.text
    assert "/assets/index-test.js" in r.text
    assert "/docs" not in r.url.path


def test_list_items_and_detail(client: TestClient) -> None:
    r = client.get("/api/v1/zones/smoke/items")
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 1
    assert body["items"][0]["kind"] == 6
    assert body["items"][0]["rawFields"]

    line_no = body["items"][0]["lineNumber"]
    g = client.get(f"/api/v1/zones/smoke/items/{line_no}")
    assert g.status_code == 200
    row = g.json()
    assert row["itemId"] == 42
    assert row["schemaVersion"] == "v57"


def test_kind_filter(client: TestClient) -> None:
    r = client.get("/api/v1/zones/smoke/items", params={"kind": 13})
    assert r.status_code == 200
    assert r.json()["total"] == 0

    r2 = client.get("/api/v1/zones/smoke/items", params={"kind": 6})
    assert r2.json()["total"] == 1


def test_validation_endpoint(client: TestClient) -> None:
    r = client.post("/api/v1/zones/smoke/validation", json={})
    assert r.status_code == 200
    assert "findings" in r.json()


def test_patch_roundtrip(client: TestClient) -> None:
    r = client.get("/api/v1/zones/smoke/items")
    line_no = r.json()["items"][0]["lineNumber"]
    patch = {"overrides": {"name": "Patched Name"}}
    p = client.patch(f"/api/v1/zones/smoke/items/{line_no}", json=patch)
    assert p.status_code == 200
    assert p.json()["name"] == "Patched Name"
    g = client.get(f"/api/v1/zones/smoke/items/{line_no}")
    assert g.json()["name"] == "Patched Name"


# ---------------------------------------------------------------------------
# Dynamic zone discovery tests
# ---------------------------------------------------------------------------

@pytest.fixture(autouse=True)
def _clear_dynamic_zones():
    """Ensure dynamic zone state doesn't leak between tests."""
    from app.services import zones as zones_svc
    zones_svc.clear_dynamic_zones()
    yield
    zones_svc.clear_dynamic_zones()


def _make_itm(directory: Path, name: str = "test.itm") -> Path:
    """Create a minimal valid .itm file."""
    tail = ",".join(["0"] * 80)
    line = f'6,v57,99,"Test","Cat","","Desc",{tail}\n'
    p = directory / name
    p.write_text(line, encoding="utf-8")
    return p


def test_add_zone_by_path(client: TestClient, tmp_path: Path) -> None:
    itm = _make_itm(tmp_path, "extra.itm")
    r = client.post("/api/v1/zones/add", json={"path": str(itm)})
    assert r.status_code == 200
    data = r.json()
    assert data["name"].endswith("extra")
    assert data["path"] == str(itm.resolve())

    # Verify it appears in the zone list
    zones = client.get("/api/v1/zones").json()
    ids = [z["id"] for z in zones]
    assert data["id"] in ids


def test_add_zone_not_found(client: TestClient) -> None:
    r = client.post("/api/v1/zones/add", json={"path": "C:/nonexistent/fake.itm"})
    assert r.status_code == 400
    assert r.json()["code"] == "ITM_NOT_FOUND"


def test_add_zone_invalid_extension(client: TestClient, tmp_path: Path) -> None:
    txt = tmp_path / "bad.txt"
    txt.write_text("not an itm", encoding="utf-8")
    r = client.post("/api/v1/zones/add", json={"path": str(txt)})
    assert r.status_code == 400
    assert r.json()["code"] == "INVALID_ITM_PATH"


def test_add_zone_deduplication(client: TestClient, tmp_path: Path) -> None:
    itm = _make_itm(tmp_path, "dup.itm")
    r1 = client.post("/api/v1/zones/add", json={"path": str(itm)})
    r2 = client.post("/api/v1/zones/add", json={"path": str(itm)})
    assert r1.json()["id"] == r2.json()["id"]

    # Should only appear once in listing
    zones = client.get("/api/v1/zones").json()
    paths = [z["path"] for z in zones]
    assert paths.count(str(itm.resolve())) == 1


def test_scan_directory(client: TestClient, tmp_path: Path) -> None:
    sub = tmp_path / "sub"
    sub.mkdir()
    _make_itm(tmp_path, "root.itm")
    _make_itm(sub, "nested.itm")

    r = client.post("/api/v1/zones/scan", json={"directory": str(tmp_path), "recursive": True})
    assert r.status_code == 200
    data = r.json()
    assert len(data["added"]) == 2


def test_scan_directory_non_recursive(client: TestClient, tmp_path: Path) -> None:
    sub = tmp_path / "sub"
    sub.mkdir()
    _make_itm(tmp_path, "root.itm")
    _make_itm(sub, "nested.itm")

    r = client.post("/api/v1/zones/scan", json={"directory": str(tmp_path), "recursive": False})
    assert r.status_code == 200
    data = r.json()
    assert len(data["added"]) == 1  # only root.itm


def test_scan_directory_not_found(client: TestClient) -> None:
    r = client.post("/api/v1/zones/scan", json={"directory": "C:/nonexistent/dir"})
    assert r.status_code == 400
    assert r.json()["code"] == "DIRECTORY_NOT_FOUND"


def test_scan_then_list_includes_all(client: TestClient, tmp_path: Path) -> None:
    _make_itm(tmp_path, "scanned.itm")
    client.post("/api/v1/zones/scan", json={"directory": str(tmp_path)})

    zones = client.get("/api/v1/zones").json()
    # Should have the manifest zone (smoke) + the scanned one
    assert len(zones) >= 2
    names = [z["name"] for z in zones]
    assert "Smoke Zone" in names
