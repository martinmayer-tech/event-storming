---
title: "Data Contract: E2E Performance Baseline"
summary: "The fields of the stored performance baseline and how the suites read and write it."
status: "active"
version: "0.13.1"
---
# Data Contract - E2E Performance Baseline

**Component:** e2e
**File:** `src/e2e/perf/baseline/ci-baseline.json`
**Schema version:** 0.2.0

The e2e package owns this file. Nothing else writes it. A maintainer commits it after an intended change in frame time or sync latency.

## Shape

```json
{
  "frameTimeMs": 0.0,
  "syncLatencyMs": 0.0,
  "recordedAt": "2026-12-09T00:00:00.000Z",
  "renderer": "ANGLE (...)",
  "commit": "abc1234"
}
```

## Fields

| Field | Type | Meaning | Rule |
|-------|------|---------|------|
| `frameTimeMs` | number | Median of the per-run 10% trimmed means of `canvas-render` durations, over 9 head runs. A base build cuts the head runs to 5 (ADR-0033). | Finite and above 0. Milliseconds. |
| `syncLatencyMs` | number | Median of all sync samples pooled across 9 rounds, 20 per round, between two Node clients (ADR-0010) | Finite and above 0. Milliseconds. |
| `recordedAt` | string | Time of the recording | ISO 8601, from `Date.toISOString()` |
| `renderer` | string | WebGL renderer string of the recording machine | Any string. The gate does not compare it. |
| `commit` | string | Short git hash of the recorded commit | Any string |

## Noise floors

The gate fails a metric only when it exceeds 110% of its baseline and rises by more than its floor.

| Field | Floor | Reason |
|-------|-------|--------|
| `frameTimeMs` | 0 ms | The 9-run trimmed mean has a spread of about 2.8%, so no floor is needed. |
| `syncLatencyMs` | 1 ms | Localhost sync latency varies by more than 10% between runs. |

## Same-runner frame-time check

In CI, the suite also runs the base commit on the same runner (ADR-0027). Frame time then fails only when two checks both fail:

- The head median exceeds 110% of `frameTimeMs` in this file.
- The head median exceeds 110% of the base median from the same runner.

Sync latency keeps the stored check only. If no base build exists or a base run throws, frame time uses the stored check only. The report names the reason.

Feature 0000006 adds 50 ms of injected delay per hop. After that change, the `syncLatencyMs` floor drops to 0 ms.

## Limits

- The file holds no more than 4,096 bytes.
- The CI suite rejects a file that is missing, larger than the limit, not valid JSON, or has a bad field. It exits non-zero and names the field.
- The CI suite never logs the raw file content. It logs the field name only.

## Writers and readers

| Actor | Access |
|-------|--------|
| `PERF_UPDATE_BASELINE=1 pnpm perf:ci`, or `--update-baseline` | Writes the file with all five fields and skips the comparison |
| `pnpm perf:ci` (default) | Reads the file and compares the two metrics through `compareToBaseline` |
| `PERF_BASE_DIR=.perf-base pnpm perf:ci` | Reads the file and adds the same-runner frame-time check through `applyPairedFrameGate` |
| `pnpm perf:gpu` | Does not read or write the file |

## Change rules

- Adding or renaming a field needs a new schema version.
- A changed baseline needs a commit that explains the intended slowdown or speed-up.
