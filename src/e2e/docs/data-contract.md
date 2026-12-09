---
title: "Data Contract: E2E Performance Baseline"
summary: "The fields of the stored performance baseline and how the suites read and write it."
status: "active"
version: "0.3.0"
---
# Data Contract - E2E Performance Baseline

**Component:** e2e
**File:** `src/e2e/perf/baseline/ci-baseline.json`
**Schema version:** 0.1.0

The e2e package owns this file. Nothing else writes it. A maintainer commits it after an intended change in frame time or sync latency.

## Shape

```json
{
  "normalisedFrameTime": 0.0,
  "syncLatencyMs": 0.0,
  "recordedAt": "2026-12-09T00:00:00.000Z",
  "renderer": "ANGLE (...)",
  "commit": "abc1234"
}
```

## Fields

| Field | Type | Meaning | Rule |
|-------|------|---------|------|
| `normalisedFrameTime` | number | Median `canvas-render` time of the scenario, divided by the calibration time | Finite and above 0. Dimensionless. |
| `syncLatencyMs` | number | Median of 20 sync samples between two browser contexts | Finite and above 0. Milliseconds. |
| `recordedAt` | string | Time of the recording | ISO 8601, from `Date.toISOString()` |
| `renderer` | string | WebGL renderer string of the recording machine | Any string. The gate does not compare it. |
| `commit` | string | Short git hash of the recorded commit | Any string |

## Limits

- The file holds no more than 4,096 bytes.
- The CI suite rejects a file that is missing, larger than the limit, not valid JSON, or has a bad field. It exits non-zero and names the field.
- The CI suite never logs the raw file content. It logs the field name only.

## Writers and readers

| Actor | Access |
|-------|--------|
| `PERF_UPDATE_BASELINE=1 pnpm perf:ci`, or `--update-baseline` | Writes the file with all five fields and skips the comparison |
| `pnpm perf:ci` (default) | Reads the file and compares the two metrics through `compareToBaseline` |
| `pnpm perf:gpu` | Does not read or write the file |

## Change rules

- Adding or renaming a field needs a new schema version.
- A changed baseline needs a commit that explains the intended slowdown or speed-up.
