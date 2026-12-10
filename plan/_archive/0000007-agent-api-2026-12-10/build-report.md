# Build report - 0000007-agent-api

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 2 | primary | 10 | 630 | 1 |
| P1 Plan | 4 | primary | 4 | 291 | 2 |
| P2 Implement | 9 | primary | 56 | 3384 | 6 |
| P3 Validate and Accept | 3 | primary | 24 | 1460 | 1 |
| P4 Ship | 0 | primary | 0 | 15 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000007-agent-api

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 2 | primary | 10 | 630 | 1 |
| P1 Plan | 4 | primary | 4 | 291 | 2 |
| P2 Implement | 9 | primary | 56 | 3384 | 6 |
| P3 Validate and Accept | 3 | primary | 24 | 1460 | 1 |
| P4 Ship | 0 | primary | 0 | 15 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.
- CI duration: not measured.

## Agent assessment

- **Parallelism:**
  - P0 ran the spike on a subagent while the agent drafted the brief.
  - P1 ran its writers in 2 parallel batches.
  - P2 ran 9 agents in 6 batches. Batch 1 ran U1, U2, and U7 in parallel. Batch 6 ran U8 and U9 in parallel.
  - P2 ran U3 to U6 one at a time, because each edits `src/sync-server/src/index.ts`.
  - P3 ran verification, the security review, and the docs edit pass in parallel.
- **Self-corrections:** 3.
  - The P1 impact scan missed `storage.test.ts`, which lists migrations by name. Avoidable: the scan should grep for migration file names.
  - U8 marked RED and GREEN 1 s apart, because earlier units made 3 of its tests pass. Avoidable: browser tests should run RED before the units they cover land.
  - P3 reworked the update check for S-001, S-002, and S-005. Avoidable: the spike tested integrated updates but no update that waits on a missing change.
- **Improvement suggestions:**
  - P1: list each Yjs update shape, including pending structs, as a forged case in the requirement.
  - P2: name the files that units share in the concurrency plan, so units can split shared wiring into a final unit.
  - P3: a test that reads a `plan/current/` file breaks after the archive. Add a check that flags such paths in tests.
- **Stops:** none. One `Rework:` line:
  - REQ-004 (U3): the update check now refuses updates that wait on missing changes and extra sticky fields (S-001, S-002, S-005).
- **Deviations at ship:** `canvas-api.test.ts` read `plan/current/openapi-spec.yaml`. It now reads the shipped `openapi.yaml`.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-004) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | primary | 8 | 1 |
| docs | primary | 1 | 0 |
| test | primary | 1 | 0 |
