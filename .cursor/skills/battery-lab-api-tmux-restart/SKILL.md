---
name: battery-lab-api-tmux-restart
description: >-
  Restarts the P3E browser FastAPI backend (uvicorn src.app.main:app on port 5400)
  inside tmux session battery-lab-console, window api; recreates api if missing.
  Uses ordered prechecks, safe port/process handling, and HTTP health probes.
  Use after code changes, when /api/v1 is unreachable, or when bouncing the lab API.
---

# Battery Lab API restart (tmux)

## Targets

| Item | Value |
|------|--------|
| tmux session | `battery-lab-console` |
| Window name | `api` |
| Pane target | `battery-lab-console:api` |
| Repo root | **`GA_Modbus_Python_App` workspace directory (absolute path on the host)** |
| Listen | `0.0.0.0:5400` |
| App module | `src.app.main:app` |

**Health probe (preferred):** `GET http://127.0.0.1:5400/api/v1/health` → JSON includes `"status":"ok"` (lightweight).

**Alternate probe:** `GET http://127.0.0.1:5400/docs` → **200**

---

## Robust procedure (run in order)

Execute on the lab host (agent runs commands; do not only instruct).

### 1 — Resolve repo and validate venv

Use the **absolute** workspace path (not a guess). Confirm the binary exists:

```bash
REPO="/path/to/GA_Modbus_Python_App"   # set to real GA_Modbus_Python_App root
test -x "$REPO/venv/bin/uvicorn" && echo "venv ok"
```

If missing: wrong `REPO` or venv not created—fix before touching tmux.

### 2 — Confirm tmux session

```bash
tmux has-session -t battery-lab-console 2>/dev/null && echo "session ok"
```

If **no**: session absent—run `./scripts/start_battery_lab_in_tmux.sh` from repo **or** ask the operator to create `battery-lab-console` with `api` + `vite`. Do **not** invent session names (`tmux list-sessions`).

### 3 — Discover whether `api` window exists

```bash
tmux list-windows -t battery-lab-console -F '#{window_index}:#{window_name}'
```

If **no line contains `:api`** (or `tmux … :api` has failed before with **`can't find window: api`**): go to **§6 Recreate**. Otherwise continue at **§4**.

Optional safety: only one `api`:

```bash
tmux list-windows -t battery-lab-console -F '#{window_name}' | grep -c '^api$' || true
```

### 4 — Assess port 5400 before (re)start

```bash
ss -tlnp | grep ':5400' || true
pgrep -af 'uvicorn' || true
```

| Situation | Action |
|-----------|--------|
| **Nothing on 5400** | Continue to start uvicorn (§5 or §6). |
| **`uvicorn` + `src.app.main` in cmdline** | Orphan or old instance. If §5: stop via **§5.1** first. If §6: prefer **SIGTERM** to that PID once (`kill -TERM <pid>`), wait **2–3 s**, re-check `ss`. Only use **`kill -9`** if still bound after TERM and you are sure it is this app. |
| **5400 held by another program** (not this uvicorn) | **Do not** kill blindly—report and stop. |

### 5 — Restart with existing `api` window

**5.1 Graceful stop**

```bash
tmux send-keys -t battery-lab-console:api C-c
```

Wait **2–3 s**. Re-check `ss -tlnp | grep 5400`. If still listening, send **one more** `C-c`, wait again. If still stuck, use **§4** table to **SIGTERM** the matching `uvicorn` PID.

**5.2 Start (cwd-safe)**

Avoid relying on a remembered shell cwd. Prefer **explicit `cd` to `REPO`** then `exec` (matches CLAUDE.md):

```bash
tmux send-keys -t battery-lab-console:api "cd $REPO && exec ./venv/bin/uvicorn src.app.main:app --host 0.0.0.0 --port 5400 --log-level info" Enter
```

If your shell expands `$REPO` incorrectly in context, inline the full path inside the string instead of `$REPO`.

**5.3 Go to §7 Verify**

### 6 — Recreate missing `api` window

Use when **§3** says there is no `api` window (e.g. only `vite`).

1. Clear **§4** so **5400 is free** for **this** app (SIGTERM orphan `uvicorn … src.app.main` if needed).
2. Create window with **cwd** and **exec** in one command:

```bash
tmux new-window -t battery-lab-console -b -n api -c "$REPO" \
  "exec ./venv/bin/uvicorn src.app.main:app --host 0.0.0.0 --port 5400 --log-level info"
```

Use **absolute** `-c` path literal if quoting is awkward.

`-b` inserts before the current window; **indices vary**—always target **`battery-lab-console:api`** by **name**.

If **`new-window`** errors because **`api` already exists**: return to **§5** (restart in place).

### 7 — Verify (fail loud)

Wait for bind and HTTP—not only grep.

```bash
# Optional: pane log last lines
tmux capture-pane -t battery-lab-console:api -p | tail -25
```

Expect a line like: `Uvicorn running on http://0.0.0.0:5400`

**Port:**

```bash
ss -tlnp | grep 5400
```

**HTTP with retries** (server may need ~1–2 s):

```bash
for i in 1 2 3 4 5 6 7 8 9 10; do
  curl -sfS --connect-timeout 1 -o /dev/null http://127.0.0.1:5400/api/v1/health && echo "health ok" && break
  sleep 1
done
```

If health fails after retries, try **`curl -sfS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5400/docs`**. **`200`** expected.

If still failing: paste pane tail + `ss` output; consider wrong `REPO`, stale code path, or port conflict (**§4**).

---

## Pane dead but window `api` exists

```bash
tmux respawn-pane -t battery-lab-console:api -k
```

Then **§5.2** (`cd` + `exec` uvicorn), or **§6** if respawn broke the layout and `api` is unusable—recreate only after **`kill-window`** or operator approval (narrow scope).

---

## Do not

- Run **two** `uvicorn src.app.main` listeners on **5400**.
- Restart or send keys into the **`vite`** window unless the user asked for the frontend—identify **`vite`** with **`list-windows`**, not a fixed index.
- **`kill -9`** except as last resort after **`SIGTERM`** and confirmed wrong/stuck PID (**§4**).

---

## Quick command reference

| Goal | Command |
|------|---------|
| List windows | `tmux list-windows -t battery-lab-console -F '#{window_index}:#{window_name}'` |
| Session exists? | `tmux has-session -t battery-lab-console` |
| Our uvicorn PIDs | `pgrep -af 'uvicorn.*src\.app\.main'` (adjust pattern if pgrep behaves oddly: `pgrep -af uvicorn \| grep src.app.main`) |
