# Verification report - Shorter Performance gate

**Feature:** 0000022-performance-gate-time

## What ran

- `pnpm perf:ci` with `CI=true`, against the local Keycloak test realm, 3 times:
  1. With `PERF_BASE_DIR` set to a built checkout of `origin/main` (`063e2a3`).
  2. With no `PERF_BASE_DIR`.
  3. With `PERF_BASE_DIR` set to a copy of the base whose page loads no script, so every base run fails.
- The PR's own CI run gives AC-3. See the PR checks.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| AC-1: 5 head and 5 base scenarios in ABBA order | CLI | verified | Run 1 printed 5 head and 5 base frame times, `Runs: 5`, and a paired ratio of 1.036 (pass). The step took 216 s. |
| AC-2: 9 sync rounds, and a head top-up to 9 after a base failure | CLI | verified | All 3 runs printed 9 sync medians. Run 2 printed 9 head runs in 187 s. Run 3 logged `base run failed`, then printed 9 head frame times and `Runs: 9`. |
| AC-3: the Performance gate job takes under 5 minutes | CI | verified | The PR #21 Performance gate job took 4 min 45 s, with 5 runs per side and a paired ratio of 1.010. |

Not verifiable: none.
