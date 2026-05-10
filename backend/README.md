# Zone Forge — Item / Weapon Editor API

FastAPI service that reads and writes Infantry `.itm` tables so the **Infantry Developer Console** (`../src`) can run in **live** mode.

Full operator guide: [`../../specs/002-weapon-editor-api/quickstart.md`](../../specs/002-weapon-editor-api/quickstart.md)

## Security (default deployment)

- **No authentication** — anyone who can reach the listener can read/write configured `.itm` files (**FR-011**).
- Bind to **`127.0.0.1`** unless you fully trust the network.

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Use `python -m uvicorn` so you don’t rely on the `Scripts` folder being on `PATH` (common on Windows). After `python -m pip install -r requirements.txt`, this works from `backend/`.

Opening **http://127.0.0.1:8000/** serves the built Infantry Developer Console when `../dist/client/assets` exists. If the frontend has not been built yet, it falls back to **http://127.0.0.1:8000/docs** (Swagger UI). The JSON API lives under **`/api/v1/...`** (for example **`/api/v1/zones`**).

Build or refresh the console assets from `zone-forge-suite/`:

```powershell
npm run build
```

Run commands from **`zone-forge-suite/backend/`** so `python -m pytest` and `app.main:app` resolve correctly.

## First-run verification (SC-007)

1. Copy `zone-forge-manifest.example.yaml` to `zone-forge-manifest.yaml` and set `itm` to a real `.itm` path on your machine.
2. Set `ZONE_FORGE_MANIFEST` to that file’s absolute path (optional if you launch from the directory containing the manifest).
3. Start the server (command above).
4. **Check A**: `curl -s http://127.0.0.1:8000/api/v1/zones` returns JSON with your zone `id`.
5. **Check B**: In the Infantry Developer Console → Settings → API `http://127.0.0.1:8000`, disable **Use mock data**, open **Items**, select the zone, open one row — detail loads without errors.

## Configuration

| Env var | Purpose |
|---------|---------|
| `ZONE_FORGE_MANIFEST` | Path to YAML manifest (default `./zone-forge-manifest.yaml`). |
| `ZONE_ASSETS_ROOT` | If set, every `itm` path must resolve under this directory (extra safety). |

## Development

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest
```

## CORS

Browser requests from the Vite dev server use `CORSMiddleware` with origins matching `http://localhost:*` and `http://127.0.0.1:*`.
