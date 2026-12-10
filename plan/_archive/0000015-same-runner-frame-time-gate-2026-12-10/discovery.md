---
title: "Discovery - 0000015-same-runner-frame-time-gate"
summary: "Raw findings for the Performance gate that fails a good build on a slow runner."
---
# Discovery - 0000015-same-runner-frame-time-gate

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000011-accessibility-2026-12-10/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, at `origin/main` (`c63437d`) plus the north-star and roadmap commits |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.11.0`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0009 (CI suite and stored baseline) and the 0000014 sync metric ADR.
- Backlog 0000015 is this row. Backlog 0000018 and 0000019 serve later rows, so they stay.
- `src/e2e/perf/ci.perf.ts` runs the scenario 9 times and compares the median `frameTimeMs` with `src/e2e/perf/baseline/ci-baseline.json`.
- `src/e2e/perf/gate.ts` fails a metric above 110% of the stored value, with a 0 ms floor for frame time.
- PR 5 failed at a ratio of 1.158 with no code change. A rerun passed at 0.872. The runner calibration read 141.1 ms against 95.0 to 128.2 ms on earlier runners.
- ADR-0009 rejected a same-job base run because the north star asks for a stored baseline.
- The north star quality bar: the CI test "fails when frame time or sync latency regresses more than 10% from the stored baseline".
- The Performance gate job took 4 min 42 s on main run 48638967256.
- Keycloak allows redirects to ports 5173 and 5180 only (`deploy/keycloak/eventstorming-realm.json`).
- The repository is public, so a second `actions/checkout` of the base commit needs no token.

## Light self-check

- Expected behaviour: the CI job builds the base commit beside the PR head on one runner. It interleaves their frame-time runs. Frame time fails only when the head exceeds 110% of the base on that runner and also exceeds 110% of the stored baseline.
- Acceptance check: unit tests cover the paired gate. The Performance gate passes on the PR with a paired ratio in the report. `pnpm perf:ci` with no base still runs the stored-baseline gate.
- Version bump: none. The change touches the e2e suite, CI, and the test realm only.
