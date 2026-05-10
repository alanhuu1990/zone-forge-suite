---
description: Restart the P3E FastAPI backend (uvicorn :5400) in tmux session battery-lab-console window api by following the lab restart skill.
---

## User input

```text
$ARGUMENTS
```

Optional notes from the user (e.g. host context). If empty, proceed with the default skill procedure.

## What you must do

1. **Read the skill** (full procedure, safety rules, and verification):  
   [`.cursor/skills/battery-lab-api-tmux-restart/SKILL.md`](.cursor/skills/battery-lab-api-tmux-restart/SKILL.md)

2. **Execute it on the machine where the lab API runs** — run the shell steps yourself (tmux, `ss`, `curl` health probes, etc.). Do not only paste instructions for the operator.

3. **Use this repo as `REPO`**: the workspace root for this project (`GA_Modbus_Python_App`), as an **absolute path** on that host (see the skill table “Repo root”).

4. **Follow the skill order**: validate venv → tmux session → `api` window → port 5400 assessment → restart (§5) or recreate window (§6) → verify §7.

5. **Report**: session/window state, whether health check passed, and any errors from tmux pane tail if verification failed.

## Do not

- Skip reading the skill — it contains the authoritative steps and “Do not” list.
- Restart the `vite` window unless the user explicitly asked for the frontend too.
