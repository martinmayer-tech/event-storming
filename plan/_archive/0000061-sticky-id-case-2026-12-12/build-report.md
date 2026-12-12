# Build report - 0000061-sticky-id-case

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 60 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 226 | 13595 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 135 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000061-sticky-id-case

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background during the Playwright run.
- **Self-corrections:** 3.
  - The agent wrote P1 artifacts before it opened the P1 block. Avoidable: open each phase block first.
  - The REST test first planted a sticky with an invalid kind, which the update check refused. Avoidable: build fixtures from `STICKY_KINDS`.
  - The index and graph edits ran over their word limits. Avoidable: run `docs-check check` before the commit.
- **Improvement suggestions:**
  - P1: grep `docs/` for the routes a unit touches, so the plan lists `agent-api.md` and `api-index.md`.
  - P2: check that PostgreSQL answers before a full suite, after any worker restart.
- **Stops and rework:**
  - Stops: none. A worker restart stopped PostgreSQL and dockerd. The agent restarted both and reran the suite.
  - Rework: none.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |
