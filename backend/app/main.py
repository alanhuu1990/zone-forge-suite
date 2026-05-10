"""FastAPI ASGI entrypoint: `uvicorn app.main:app`."""

from __future__ import annotations

import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles

from app.exceptions import ApiError
from app.logging_config import setup_logging
from app.models.schemas import ErrorResponse
from app.routes import items, validation, zones

setup_logging()
_log = logging.getLogger(__name__)

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "dist" / "client"
FRONTEND_ASSETS = FRONTEND_DIST / "assets"


def _frontend_entry_asset() -> str | None:
    if not FRONTEND_ASSETS.is_dir():
        return None

    for asset in FRONTEND_ASSETS.glob("index-*.js"):
        try:
            if "hydrateRoot(document" in asset.read_text(encoding="utf-8"):
                return f"/assets/{asset.name}"
        except OSError:
            continue
    return None


def _frontend_stylesheet() -> str | None:
    if not FRONTEND_ASSETS.is_dir():
        return None
    stylesheet = next(FRONTEND_ASSETS.glob("styles-*.css"), None)
    if stylesheet is None:
        return None
    return f"/assets/{stylesheet.name}"


def _frontend_html(entry_asset: str) -> str:
    stylesheet = _frontend_stylesheet()
    stylesheet_tag = (
        f'<link rel="stylesheet" crossorigin href="{stylesheet}">' if stylesheet else ""
    )
    return f"""<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Infantry Developer Console</title>
    <meta name="description" content="Authoring console for Infantry Online private-server zone data files.">
    {stylesheet_tag}
  </head>
  <body>
    <script type="module" crossorigin src="{entry_asset}"></script>
  </body>
</html>"""


def create_app() -> FastAPI:
    app = FastAPI(
        title="Zone Forge Item API",
        version="0.1.0",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=r"https?://(127\.0\.0\.1|localhost)(:\d+)?",
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(zones.router, prefix="/api/v1")
    app.include_router(items.router, prefix="/api/v1")
    app.include_router(validation.router, prefix="/api/v1")

    @app.get("/", include_in_schema=False)
    async def root() -> Response:
        """Serve the console shell when built, otherwise land on interactive API docs."""
        entry_asset = _frontend_entry_asset()
        if entry_asset is not None:
            return HTMLResponse(_frontend_html(entry_asset))
        return RedirectResponse(url="/docs", status_code=302)

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon() -> Response:
        return Response(status_code=204)

    if FRONTEND_ASSETS.is_dir():
        app.mount(
            "/assets",
            StaticFiles(directory=FRONTEND_ASSETS),
            name="frontend-assets",
        )

        @app.get("/{full_path:path}", include_in_schema=False)
        async def frontend_app(full_path: str) -> Response:
            """Allow direct loads of frontend routes such as /items and /settings."""
            requested = (FRONTEND_DIST / full_path).resolve()
            try:
                requested.relative_to(FRONTEND_DIST)
            except ValueError:
                requested = FRONTEND_DIST

            if requested.is_file():
                return FileResponse(requested)

            entry_asset = _frontend_entry_asset()
            if entry_asset is not None:
                return HTMLResponse(_frontend_html(entry_asset))
            return RedirectResponse(url="/docs", status_code=302)

    @app.exception_handler(ApiError)
    async def api_error_handler(_request: Request, exc: ApiError) -> JSONResponse:
        _log.warning(
            "api_error status=%s code=%s zone=%s line=%s detail=%s",
            exc.status_code,
            exc.body.code,
            exc.body.zone_id,
            exc.body.line_number,
            exc.body.detail,
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=jsonable_encoder(exc.body.model_dump(by_alias=True)),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        err = ErrorResponse(
            detail="; ".join(str(e.get("msg")) for e in exc.errors()),
            code="REQUEST_VALIDATION_FAILED",
        )
        return JSONResponse(
            status_code=422,
            content=jsonable_encoder(err.model_dump(by_alias=True)),
        )

    return app


app = create_app()
