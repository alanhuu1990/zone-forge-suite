---
name: changelog-update
description: >-
  Updates CHANGELOG.md and software version by analyzing Git history since the
  last recorded release, applying semantic versioning, and syncing version
  files (package.json, pyproject.toml, etc.). Use when the user runs
  /changelog-update, asks to bump the version, refresh the changelog, or
  record changes since the last release.
---

# Changelog and version bump (`/changelog-update`)

You are updating the project changelog and software version number.

## Goal

Automatically update the changelog page by analyzing all Git changes made since the last recorded software version. The changelog must reflect merged PRs, direct commits, and independent feature/fix changes that occurred after the previous version bump.

## Instructions

1. **Locate the changelog page/file.**
   - Search for files named like:
     - `CHANGELOG.md`
     - `changelog.md`
     - `src/pages/Changelog.*`
     - `src/app/changelog/*`
     - `docs/changelog.*`
   - If multiple changelog files exist, identify the one used by the application UI (e.g. imported by the app, linked from docs site config, or referenced in `package.json` / CI).

2. **Identify the current/latest software version.**
   - Read the latest version shown in the changelog (top unreleased or latest `## [x.y.z]`).
   - Also check package/version files if present:
     - `package.json` (root and monorepo packages, e.g. `battery-lab-console/package.json`)
     - `pyproject.toml`
     - `setup.py` / `setup.cfg`
     - Backend config/version constants (e.g. FastAPI app metadata, `__version__` in `src/`)
   - Treat the **changelog** as the source of truth unless another version file is clearly newer (e.g. tag matches file but changelog lags—then reconcile and note the inconsistency).

3. **Determine the Git range.**
   - Find the Git commit, tag, or approximate date associated with the last changelog version bump (search changelog for version line, then `git log -1 --grep`, `git tag -l`, or `git log -n 20 -- CHANGELOG.md`).
   - Inspect commits after that point: `git log <range> --oneline`, `git log <range> --merges`, and shortlog as needed.
   - Include:
     - merged PR commits
     - squash merges
     - direct commits
     - fixup/refactor commits
     - backend and frontend changes
     - test, docs, config, and build changes

4. **Summarize all meaningful changes since the last version.**  
   Group into categories when applicable (match existing changelog style if present):
   - Added
   - Changed
   - Fixed
   - Removed
   - Security
   - Internal / Maintenance

5. **Decide the version bump using semantic versioning:**
   - **Major**: breaking changes, major architecture changes, incompatible API/data/schema changes, removed features, migration-required changes.
   - **Minor**: new features, major enhancements, new UI pages, new workflows, new APIs, non-breaking schema additions.
   - **Patch**: bug fixes, small UI improvements, refactors, documentation updates, tests, minor internal improvements.

6. **If multiple changes exist, choose the highest required bump.**
   - Example: five bug fixes and one new feature → **minor**.
   - Example: any breaking change → **major**.

7. **Update the changelog.**
   - Add a new entry at the top (below any `[Unreleased]` section if the project uses Keep a Changelog that way).
   - Use **today’s date** from the user/session context (authoritative when provided in user_info).
   - Include the **new** version number.
   - Use concise but specific bullets; mention user-facing impact where possible.
   - Avoid raw commit hashes unless the existing changelog style uses them.

8. **Update version references if applicable.**
   - Update `package.json`, backend version constants, or app metadata **only** if the project already tracks version there.
   - Keep all version references **consistent** across touched files.

9. **Do not invent changes.**
   - Every changelog item must be supported by actual commits, PRs, or inspected diffs (`git show`, file reads).
   - If uncertain, open the relevant files or commit before writing the entry.

10. **Final output to the user:**
    - Old version and new version.
    - Why the bump level was chosen (one short paragraph).
    - Which changelog sections/files were updated.
    - Any other version files changed.

## Git commands (reference)

Run from repository root; adjust ref after identifying last release tag or commit:

```bash
git describe --tags --abbrev=0 2>/dev/null || true
git log <LAST_RELEASE_REF>..HEAD --oneline
git log <LAST_RELEASE_REF>..HEAD --merges --oneline
```

If no tag exists, use the commit that introduced the latest `## [x.y.z]` in the changelog.

## Expected behavior

When the user runs **`/changelog-update`** or asks to update the changelog from the last version:

1. Discover changelog + current version.
2. Compute git range and summarize real changes.
3. Pick semver bump (max of required bumps).
4. Edit changelog (+ version files only where the repo already does).
5. Report old/new version, rationale, and files touched.

## Project notes (GA Modbus / Battery Lab)

- Primary human changelog is often repo-root **`CHANGELOG.md`**; confirm before editing duplicates.
- Frontend may duplicate version in **`battery-lab-console/package.json`**; sync if that file’s version tracks releases.
- Python may expose version in **`pyproject.toml`** or `src/**/__init__.py`; align only if the project standard is to bump those with releases.
