# Infantry Developer Console — Build Plan

A dark, dense, professional game-tools SPA for editing Infantry `.itm` data files. Built on the existing TanStack Start + Tailwind v4 + shadcn stack with a mocked API layer that can be swapped for FastAPI later.

## Routes (file-based)

- `src/routes/index.tsx` — Dashboard with tool cards + connection status
- `src/routes/items.tsx` — Item Editor layout (zone selector + master list + detail inspector)
- `src/routes/items.validate.tsx` — Validation report (warnings list)
- `src/routes/settings.tsx` — API base URL + "Use mock data" toggle
- Shared header in `__root.tsx` with nav, mock/live status pill, monospace branding

## Design system (src/styles.css)

- Dark default (no theme toggle needed initially); near-black background, panel surface one step lighter, hairline borders
- Accent: **amber** (`oklch` token) for primary actions, kind badges, focus rings
- Tokens: `--surface`, `--surface-elevated`, `--border-subtle`, `--accent`, `--accent-foreground`, `--mono` font stack
- Typography: Inter for UI, JetBrains Mono for IDs / paths / raw column values
- Density: compact row heights (28–32px), tabular-nums, WCAG AA contrast

## Mock API layer

`src/lib/api/` (client-safe; no server functions needed yet):
- `client.ts` — reads base URL + `useMock` from a Zustand store (persisted to localStorage)
- `mock/zones.ts` — 2–3 zones (CTFPL, USL, SKMU)
- `mock/items.ts` — generator producing ~40 items across kinds 4/6/7/13 with `rawFields` length ≥ 80, realistic names + long descriptions
- `endpoints.ts` — typed fns: `listZones`, `listItems`, `getItem`, `patchItem`; each branches on `useMock` (mock now, `fetch()` later) so swap is one-line

Wired through TanStack Query (`QueryClientProvider` already set up in root).

## Item Editor (`/items`) — core experience

Two-pane resizable layout (`react-resizable-panels` if available, else CSS grid):

**Left pane — Master list**
- Zone selector (Select) + file path chip (`ctfpl.itm`) in monospace
- Sticky search input (debounced 150ms) — matches name / itemId / category / description substring
- Filter row: kind multi-select (4/6/7/13 with labels Ammo/Weapon/Vehicle/Armor), category chips
- Virtualized list (`@tanstack/react-virtual`) of rows showing: kind badge, itemId (mono), name, category
- Keyboard: `/` focuses search; `j`/`k` + arrows move selection; Enter opens detail

**Right pane — Detail inspector**
- Header: name, itemId (mono), kind badge, dirty indicator
- Action bar: Save / Revert (disabled until dirty), Copy CSV, Copy JSON, Validate
- Tabs:
  - **Summary** — labeled inputs: name, category, macro, description (textarea)
  - **Raw columns** — virtualized table (col index, label or `col {n}`, value Input), top-of-tab "Jump to column" search
  - **History** — stub card "Last saved: —"
- Edits held in local component state; PATCH on Save; toast via sonner

## Dashboard (`/`)

Grid of cards: **Item Editor** (active link), **Zone Assets**, **Blob Browser**, **Level Tools** (stubs with "Coming soon" badge). Footer strip shows API base URL + Mock/Live status.

## Validate (`/items/validate`)

Runs client-side checks across current zone's items:
- Empty `name`
- Duplicate `itemId`
- Suspicious numeric fields (mock: any rawField parsing as number > 1e7)
Non-blocking warning list grouped by severity.

## Settings (`/settings`)

- Input: API base URL (default `http://127.0.0.1:8000`)
- Switch: Use mock data (default ON)
- Persisted via Zustand `persist` middleware

## State & libraries

- `@tanstack/react-query` (already installed) — server cache
- `@tanstack/react-virtual` — list + raw-columns virtualization (add if missing)
- `zustand` — settings store (add if missing)
- `sonner` — toasts (already available)
- shadcn primitives already present: Card, Tabs, Table, Dialog, Badge, Input, Select, Button, Tooltip, Command (for `/` palette upgrade later)

## Out of scope (per spec)

No real file I/O, no game canvas, no WebSocket. Mobile usable but desktop-first.

## Implementation order

1. Design tokens (dark + amber) + monospace font wiring
2. Settings store + mock API layer + seed generator
3. Root header with nav + status pill; replace placeholder index with Dashboard
4. `/items` shell: zone select, virtualized master list, search/filter
5. Detail inspector: Summary tab + dirty state + Save/Revert + toasts
6. Raw columns virtualized grid + Copy CSV/JSON + Jump to column
7. `/items/validate` warnings page
8. `/settings` page
9. Polish: keyboard shortcuts, empty/loading states, focus rings
