---
name: battery-lab-stack-health
description: >-
  Verifies the Battery Lab stack in tmux: FastAPI (uvicorn :5400, window api) and
  Battery Lab Console (Vite :8081, window vite). Checks listeners and HTTP probes;
  restarts one or both via tmux when down. Use when the console cannot load, /api/v1
  is unreachable, lab hosts need a health pass after reboot, or the user asks to
  confirm both backend and frontend are running in battery-lab-console.
---

# Battery Lab stack health (tmux API + Vite)

## Targets

| Item | Value |
|------|--------|
| Default tmux session | `battery-lab-console` (override with `BATTERY_LAB_TMUX_SESSION`) |
| Backend window | `api` — pane target `battery-lab-console:api` |
| Frontend window | `vite` — pane target `battery-lab-console:vite` |
| Backend listen | `0.0.0.0:5400` |
| Frontend listen | `::` / `0.0.0.0:8081` (see `battery-lab-console/vite.config.ts`) |
| Repo root (cwd for uvicorn) | `GA_Modbus_Python_App` workspace root |

Confirm layout: `tmux list-windows -t battery-lab-console` (expect windows named `api` and `vite`).

Bootstrap if the session does not exist: from repo root `./scripts/start_battery_lab_in_tmux.sh` (creates session and starts both processes). **Note:** If the session already exists, that script only attaches—it does not start missing servers; use the checks and restarts below.

## Verification (agent runs these; do not only instruct)

Use `SESSION="${BATTERY_LAB_TMUX_SESSION:-battery-lab-console}"`.

### 1. Session and windows

```bash
tmux has-session -t "$SESSION" 2>/dev/null && tmux list-windows -t "$SESSION"
```

If no session: run `./scripts/start_battery_lab_in_tmux.sh` from repo root (or tell the operator to), then re-check.

### 2. Ports

```bash
ss -tlnp | grep -E ':5400|:8081' || true
```

Expect a listener on **5400** (backend) and **8081** (Vite dev or preview).

### 3. HTTP probes (stronger than ports alone)

- **Backend:** `GET /api/v1/health` returns JSON with `"status":"ok"` (see `src/app/api/routes/health.py`).

  ```bash
  curl -sfS --max-time 3 http://127.0.0.1:5400/api/v1/health | head -c 200
  ```

- **Frontend:** dev server should answer on the root path (HTML).

  ```bash
  curl -sfS --max-time 3 -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8081/
  ```

Expect `200` (or another success code). If curl fails but the port is open, capture the `vite` pane: `tmux capture-pane -t "$SESSION":vite -p | tail -25`.

**Restart order:** If **both** are unhealthy, fix **api** first (Vite proxies `/api` and `/ws` to `VITE_PROXY_TARGET`, default `http://127.0.0.1:5400`).

## Restart backend (`api` window)

Aligns with `.cursor/skills/battery-lab-api-tmux-restart` (same procedure).

1. Graceful stop:

   ```bash
   tmux send-keys -t "$SESSION":api C-c
   ```

   Wait ~2s. Optional: `tmux capture-pane -t "$SESSION":api -p | tail -15` until shutdown or shell prompt.

2. Start (replace `$ROOT` with absolute repo root on that host):

   ```bash
   tmux send-keys -t "$SESSION":api "cd \"$ROOT\" && source venv/bin/activate && exec ./venv/bin/uvicorn src.app.main:app --host 0.0.0.0 --port 5400 --log-level info" Enter
   ```

   If `venv` layout matches `start_battery_lab_in_tmux.sh`, `exec uvicorn` without `./venv/bin/` is also fine when the shell is already activated.

3. Verify: `ss -tlnp | grep 5400` and `curl -sfS http://127.0.0.1:5400/api/v1/health`.

**Pane dead after crash:**

```bash
tmux respawn-pane -t "$SESSION":api -k
```

Then send the same `cd` + `source venv/bin/activate` + `exec uvicorn ...` line as in step 2.

## Restart frontend (`vite` window)

1. Graceful stop:

   ```bash
   tmux send-keys -t "$SESSION":vite C-c
   ```

   Wait ~2s for the Node/Vite process to exit.

2. Start — default matches `scripts/start_battery_lab_in_tmux.sh`:

   ```bash
   tmux send-keys -t "$SESSION":vite "cd \"$ROOT/battery-lab-console\" && npm run dev" Enter
   ```

   For **production preview** after a build (same port 8081 per `vite.config.ts`):

   ```bash
   tmux send-keys -t "$SESSION":vite "cd \"$ROOT/battery-lab-console\" && npm run preview -- --host :: --port 8081" Enter
   ```

   To mirror a custom lab setup, the operator may use `VITE_CMD` in the shell script; in tmux, paste the same command they normally use.

3. Verify: `ss -tlnp | grep 8081` and `curl -sfS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8081/`.

**Pane dead:**

```bash
tmux respawn-pane -t "$SESSION":vite -k
```

Then repeat the `cd` + `npm run dev` (or preview) line.

## Duplicate listeners / stray processes

Before restarting, if ports are held by **non-tmux** processes (stale uvicorn/node):

```bash
pgrep -af 'uvicorn src.app.main'
pgrep -af 'vite|node.*8081'
```

Stop duplicates only when they are clearly stray Battery Lab instances; prefer fixing the intended tmux panes first.

## Do not

- Leave two uvicorn processes on **5400** or two Vite servers on **8081**.
- Restart **vite** alone when the failure is **backend** health or `/api/v1`—fix `api` first, then re-test the console.
- Assume window indices (`0`, `1`)—use names `api` and `vite` as in `start_battery_lab_in_tmux.sh`.

## Quick decision table

| Symptom | Likely action |
|---------|----------------|
| `curl` to `/api/v1/health` fails; 5400 closed | Restart `api` |
| API OK; `8081` closed or root URL fails | Restart `vite` |
| Both fail | Restart `api`, verify, then restart `vite` |
| No tmux session | `./scripts/start_battery_lab_in_tmux.sh` from repo root |
