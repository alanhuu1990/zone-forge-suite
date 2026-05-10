---
name: csv-consolidation-merge
description: Consolidates and merges partial charge or discharge CSV files into full SOC-range CSVs; moves source files into incomplete subfolders and names the output after the latest file by timestamp. Use when merging CSVs, consolidating charge/discharge data, building 0-100% or 100-0% SOC files, or when the user mentions incomplete CSVs, final-test-covered, or SOC range consolidation.
---

# CSV consolidation and merge

## When to use

- User asks to merge, consolidate, or combine charge and/or discharge CSV files.
- User wants full 0–100% SOC (charge) or 100–0% SOC (discharge) from multiple partial files.
- User mentions moving incomplete files into an `incomplete` subfolder and naming the consolidated file after the latest source.

## Workflow

1. **Input layout**: Base directory contains `charge/` and `discharge/`; each holds one or more partial CSVs (e.g. timestamped filenames like `YYYYMMDD_HHMMSS-0632-0000.csv`).
2. **Order**: Sort CSVs by filename timestamp (`YYYYMMDD_HHMMSS`); merge rows in that chronological order.
3. **Move sources**: Move all source CSVs from `charge/` into `charge/incomplete/`, and from `discharge/` into `discharge/incomplete/` (create `incomplete` if needed).
4. **Output**: Write one consolidated CSV per phase. **Name the file the same as the latest source** (newest timestamp). Place it in the same phase folder (`charge/` or `discharge/`).
5. **Schema**: Assume one header row; same columns across files. Do not duplicate the header when concatenating.

## Script

Use the project script; do not reimplement the logic from scratch.

**Location**: `tools/consolidate_soc_csvs.py`

**Run** (from repo root):

```bash
# Default base: test-artifacts/0632/final-test-covered
python tools/consolidate_soc_csvs.py

# Explicit base path (e.g. another serial or path)
python tools/consolidate_soc_csvs.py "/path/to/final-test-covered"
```

**Behavior**:
- Reads only `.csv` files **directly** in `charge/` and `discharge/` (ignores `incomplete/`).
- Sorts by `YYYYMMDD_HHMMSS` in the filename.
- Merges rows (single header from first file).
- Moves every source CSV into `phase/incomplete/`.
- Writes consolidated to `charge/<latest>.csv` and `discharge/<latest>.csv`.
- Prints row counts and SOC min/max per output.

## Resulting layout

After a run:

```
final-test-covered/
  charge/
    <latest>.csv              # Consolidated full charge (e.g. 20260218_103220-0632-0000.csv)
    incomplete/
      <older1>.csv
      <older2>.csv
  discharge/
    <latest>.csv              # Consolidated full discharge
    incomplete/
      <older1>.csv
      <older2>.csv
```

## Adapting for other projects

If the user needs the same workflow in a different repo or without the script:

1. **Sort** CSVs by a deterministic order (e.g. timestamp in filename or first-column datetime).
2. **Merge**: One header, then all data rows in order.
3. **Move** all source files into a subfolder (e.g. `incomplete/`) before writing the merged file to avoid overwriting a file still being read.
4. **Name** the merged file after the latest source (e.g. newest timestamp) so downstream tools or naming conventions stay consistent.

## Reference

- Script source: [tools/consolidate_soc_csvs.py](../../tools/consolidate_soc_csvs.py)
- SOC column used for summary: `fg_state_of_charge` (integer percent). Script uses it only for reporting; merge order is by filename timestamp.
