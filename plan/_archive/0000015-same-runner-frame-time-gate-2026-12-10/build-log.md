---
title: "Build Log - 0000015-same-runner-frame-time-gate"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000015-same-runner-frame-time-gate

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000015-same-runner-frame-time-gate` |
| Pipeline start | `2026-12-10T21:43:52Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-10T21:43:52Z` |
| End | `2026-12-10T21:45:42Z` |
| Wall clock | `1` |
| Wall clock (s) | `110` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Track: light. The row changes one gate in the e2e suite and CI, with no new component or schema change (2026-12-10T21:45:28Z)
- Backlog pickup: 0000015 pulled in (this row). 0000018 and 0000019 left for later rows (2026-12-10T21:45:28Z)
- Baseline: clean-clone pnpm test with install started, output in the scratchpad baseline-0000015.txt. The first attempt ran with no install and failed with vitest not found (2026-12-10T21:45:28Z)
- Run speed: standard (2026-12-10T21:45:28Z)
- Design confirmed: agent (2026-12-10T21:45:28Z)
- Complete: P0 (2026-12-10T21:45:42Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-10T21:45:42Z` |
| End | `2026-12-10T21:46:05Z` |
| Wall clock | `0` |
| Wall clock (s) | `23` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Light track: the design and ADR-0027 carry the plan. US-001 holds three acceptance criteria (2026-12-10T21:46:01Z)
- Complete: P1 (2026-12-10T21:46:05Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-10T21:46:05Z` |
| End | `2026-12-10T22:01:32Z` |
| Wall clock | `15` |
| Wall clock (s) | `927` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-10T21:46:27Z)
- GREEN: U1 (2026-12-10T21:46:39Z)
- Done: U1 (code, inline, none, 2026-12-10T21:46:42Z)
- Tests run: REQ-001: perf/pairedGate.test.ts, 8 passed (2026-12-10T21:46:42Z)
- RED: U2 (2026-12-10T21:46:52Z)
- Baseline: clean clone passed 762, skipped 62 (sync-server PostgreSQL tests with no database), no failed suite (2026-12-10T21:47:53Z)
- GREEN: U2 (2026-12-10T21:49:38Z)
- Tests run: REQ-002: perf/report.test.ts and the e2e Vitest set, 44 passed (2026-12-10T21:49:40Z)
- Rework: REQ-002 (U2): a string replace put two URIs in one realm redirect entry, and Keycloak refused to start (2026-12-10T21:51:57Z)
- RED: U3 (2026-12-10T21:52:18Z)
- GREEN: U3 (2026-12-10T21:52:52Z)
- Done: U3 (content, inline, none, 2026-12-10T21:52:52Z)
- Done: U2 (code, inline, none, 2026-12-10T21:58:16Z)
- Tests run: REQ-002: PERF_BASE_DIR=.perf-base pnpm perf:ci, 2 passed. Paired ratio 1.000, base median 0.2278 ms, head median 0.2277 ms, frame test 5.2 min (2026-12-10T21:58:16Z)
- Requirement change: cosmetic: design Component Paths gains eslint.config.js, so local lint skips the .perf-base checkout. Found in P2, no re-run (2026-12-10T22:01:15Z)
- Tests run: full suite: 772 passed, 0 failed, 62 skipped. Lint and type checks pass with .perf-base ignored by ESLint (2026-12-10T22:01:32Z)
- Complete: P2 (2026-12-10T22:01:32Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-10T22:01:37Z` |
| End | `2026-12-10T22:05:44Z` |
| Wall clock | `4` |
| Wall clock (s) | `247` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: subagent, 1 cycle, 8 fixes in 6 docs, prose-check exit 0 (2026-12-10T22:03:22Z)
- Verified: AC-1 to AC-3 by a paired and an unpaired perf:ci run. Clean clone passed 772, skipped 62. Security: overall low, no open finding (2026-12-10T22:05:44Z)
- Complete: P3 (2026-12-10T22:05:44Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-10T22:05:48Z` |
| End | `2026-12-10T22:13:56Z` |
| Wall clock | `8` |
| Wall clock (s) | `488` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1. A string replace put two URIs in one realm redirect entry (2026-12-10T22:06:00Z)
- Complete: P4 (2026-12-10T22:06:00Z)

- P4 closed: 2026-12-10T22:13:56Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `30` |
| Total wall clock (s) | `1804` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 16s (run 48658774463, 2026-12-10T22:14:25Z)
- Merged: PR #15 (2026-12-10T22:13:56Z)
