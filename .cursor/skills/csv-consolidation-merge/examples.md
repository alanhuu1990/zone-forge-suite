# CSV consolidation examples

## Example 1: Default run (0632 final-test-covered)

Base path defaults to `test-artifacts/0632/final-test-covered` when no argument is given.

```bash
python tools/consolidate_soc_csvs.py
```

**Before**: `charge/` has `20260213_140722-0632-0000.csv` (1–9% SOC), `20260218_103220-0632-0000.csv` (9–100% SOC).

**After**: `charge/incomplete/` contains both originals; `charge/20260218_103220-0632-0000.csv` is the consolidated 1–100% SOC file.

## Example 2: Explicit base path

When data lives elsewhere (e.g. different drive or serial number):

```bash
python tools/consolidate_soc_csvs.py "U:\path\to\final-test-covered"
```

## Example 3: What the agent should do when asked to “merge charge and discharge CSVs”

1. Confirm the directory that has `charge/` and `discharge/`.
2. Run `tools/consolidate_soc_csvs.py` with that path.
3. Confirm that consolidated files appear in `charge/` and `discharge/` and that source files are under `charge/incomplete/` and `discharge/incomplete/`.
