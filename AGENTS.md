# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Zone Forge Suite is an authoring console for editing Infantry Online private-server `.itm` data files. It has two parts:

- **Frontend** — A TanStack Start (React SSR) SPA deployed to Cloudflare Workers. Located in `src/`.
- **Backend** — A FastAPI service that reads/writes physical `.itm` files on disk. Located in `backend/`.

The frontend can operate in two modes controlled by a Zustand-persisted setting (`src/lib/settings-store.ts`):
- **Mock mode** — all data served from in-browser fixtures (`src/lib/api/mock-data.ts`), no backend needed.
- **Live mode** — fetches from the FastAPI backend at a user-configured base URL (default `http://127.0.0.1:8000`).

## Build & Dev Commands

### Frontend (run from repo root `zone-forge-suite/`)

```
npm install              # install dependencies
npm run dev              # Vite dev server (TanStack Start SSR)
npm run build            # production build (outputs to dist/)
npm run lint             # ESLint
npm run format           # Prettier (write mode)
```

### Backend (run from `backend/`)

```
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000   # start server
```

### Backend Tests

```
python -m pytest                     # run all tests (from backend/)
python -m pytest tests/test_smoke.py # run a specific test file
python -m pytest -k test_patch       # run tests matching a pattern
```

Tests use `FastAPI.TestClient` with `tmp_path` fixtures and `monkeypatch` to set `ZONE_FORGE_MANIFEST`. No external services are needed.

### Frontend Type Checking

There is no dedicated `typecheck` script. Use the TypeScript compiler directly:

```
npx tsc --noEmit
```

## Architecture

### Frontend Stack

- **TanStack Start** for SSR + file-based routing (`src/routes/`)
- **TanStack React Query** for server-state caching
- **TanStack React Virtual** for virtualized item lists
- **Zustand** for client settings (API URL, mock toggle) persisted to localStorage
- **shadcn/ui** (New York style) + Radix primitives for UI components
- **Tailwind CSS v4** with `@tailwindcss/vite` plugin
- **Cloudflare Workers** as the deployment target via `@cloudflare/vite-plugin`

Path alias: `@/*` maps to `src/*`.

### Frontend Key Modules

- `src/server.ts` — Custom Cloudflare Workers fetch handler wrapping TanStack Start's server entry. Catches SSR errors and renders a branded error page. This is the `main` entry in `wrangler.jsonc`.
- `src/start.ts` — TanStack Start instance with error middleware.
- `src/router.tsx` — Creates the TanStack router with a `QueryClient` in context.
- `src/lib/api/endpoints.ts` — Typed API client functions (`listZones`, `listItems`, `getItem`, `patchItem`, `validateZone`). Reads `apiBaseUrl` from the Zustand store. Does NOT branch on mock/live — consumers choose which data source to call.
- `src/lib/api/mock-data.ts` — In-memory mock data generator for ~40 items across 4 item kinds. `getMockItems()` and `patchMockItem()` persist in a per-zone store during the session.
- `src/lib/api/types.ts` — Shared TypeScript interfaces (`Zone`, `ItemRow`, `PagedItems`, `ValidationFinding`, etc.). Item kinds: 4=Ammo, 6=Weapon, 7=Vehicle, 13=Armor.
- `src/components/items/` — Item editor UI: `item-list.tsx` (virtualized master list), `item-inspector.tsx` (detail pane with Summary/Raw Columns tabs), `kind-badge.tsx`, `raw-columns-grid.tsx`.

### Frontend Routes

- `/` — Dashboard with tool cards (only Item Editor is active; others are stubs).
- `/items` — Two-pane resizable item editor (zone selector → item list → detail inspector).
- `/items/validate` — Validation report. Uses server-side `POST /api/v1/zones/{id}/validation` in live mode, or runs equivalent client-side checks in mock mode.
- `/settings` — API base URL and mock toggle.

### Backend Architecture

Standard FastAPI layered structure:
- `app/main.py` — ASGI app factory (`create_app()`), CORS config, exception handlers, serves built frontend assets from `../dist/client/` when available.
- `app/routes/` — API route modules (`zones.py`, `items.py`, `validation.py`), all mounted under `/api/v1`.
- `app/services/zones.py` — Loads zone manifest from YAML (`ZONE_FORGE_MANIFEST` env var). Resolves `.itm` paths relative to the manifest file. Optional `ZONE_ASSETS_ROOT` sandbox.
- `app/services/itm_csv.py` — Parses/serializes `.itm` files as CSV. Atomic writes via temp file + `os.replace`. Core functions: `load_all_items`, `get_item_at_line`, `apply_patch`, `replace_line_and_save`.
- `app/services/validation.py` — Validation rules (empty name, duplicate itemId, suspicious magnitude, empty description). Rules mirror the client-side implementation in `src/routes/items.validate.tsx`.
- `app/models/schemas.py` — Pydantic v2 models with camelCase JSON aliases to match the frontend TypeScript types in `src/lib/api/types.ts`.
- `app/exceptions.py` — `ApiError` exception class with structured JSON error bodies (`detail`, `code`, `zoneId`, `lineNumber`).

### Backend API Endpoints

- `GET /api/v1/zones` — List zones from the YAML manifest.
- `GET /api/v1/zones/{zoneId}/items` — List all items (optional `kind` filter, pagination).
- `GET /api/v1/zones/{zoneId}/items/{lineNumber}` — Single item by line number.
- `PATCH /api/v1/zones/{zoneId}/items/{lineNumber}` — Update item via `rawFields` and/or `overrides`.
- `POST /api/v1/zones/{zoneId}/validation` — Run validation scan (optional `kinds` filter).

### Zone Manifest

The backend discovers `.itm` files via a YAML manifest. See `backend/zone-forge-manifest.example.yaml`. Set the `ZONE_FORGE_MANIFEST` env var to the manifest path, or place `zone-forge-manifest.yaml` in the `backend/` working directory.

## Key Conventions

- **Frontend/backend type parity** — Pydantic models in `app/models/schemas.py` use camelCase aliases to match TypeScript interfaces in `src/lib/api/types.ts`. Keep these in sync when modifying the API contract.
- **Validation rule parity** — Client-side validation in `src/routes/items.validate.tsx` (`computeClientFindings`) must mirror server-side rules in `backend/app/services/validation.py` (`run_validation`).
- **Vite config** — `@lovable.dev/vite-tanstack-config` bundles TanStack Start, React, Tailwind, Cloudflare, and tsconfig-paths plugins. Do NOT add these plugins manually or duplicates will break the build.
- **Server-only imports** — TanStack Start does not use the Next.js `server-only` package. The ESLint config enforces this with a `no-restricted-imports` rule. Use `*.server.ts` naming or `@tanstack/react-start/server-only` instead.
- **ITM line numbers are 1-indexed** — The `lineNumber` field throughout the codebase is the physical line number in the `.itm` file (1-based). Array index = lineNumber - 1.
- **Atomic file writes** — `itm_csv.py` writes to a temp file then uses `os.replace` to avoid partial writes.
- **Prettier config** — 100 char print width, double quotes, trailing commas, semicolons.
- **Route generation** — `src/routeTree.gen.ts` is auto-generated by the TanStack Router plugin. Do not edit it manually; it updates when route files change.
