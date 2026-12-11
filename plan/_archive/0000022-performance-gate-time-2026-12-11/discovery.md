---
title: "Discovery - 0000022-performance-gate-time"
summary: "Raw findings for the Performance gate job that grew to 7 minutes after the same-runner comparison."
---
# Discovery - 0000022-performance-gate-time

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000021-branch-reset-push-2026-12-11/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` (`063e2a3`) after PR #20 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.13.1`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0009 (performance suites and baseline) and 0027 (same-runner frame-time gate).
- Backlog 0000022 is this row. 0000023 to 0000025 serve rows 20 to 22, so they stay.
- Step times of the PR #20 Performance gate job, run 48703517460:
  - `pnpm perf:ci`: 389 s. The frame-time test took 5.6 min and the scale test 45 s.
  - Playwright install with system packages: 68 s.
  - Keycloak start: 33 s.
  - Base checkout and build: 4 s.
- The frame-time test runs 9 head and 9 base scenarios, about 19 s each. Each head run also takes 20 sync latency samples.
- Per-run frame times on PR #20 spread from 0.358 to 0.407 ms on the head side, about ±6%.
- The stored-baseline frame time (0.8979 ms) sits far above the current 0.387 ms. The paired ratio decides most verdicts.

## Light self-check

- Expected behaviour: the paired gate runs 5 head and 5 base scenarios. Sync latency keeps 9 rounds of 20 samples. If the base fails, the head side tops up to 9 runs.
- Keycloak starts in the background before the Playwright install.
- Acceptance check: the PR's Performance gate job takes under 5 minutes, and the report shows 5 paired runs per side.
- Version bump: none for the product. Only CI and tests change.
