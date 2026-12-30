# Build report - 0000202-pivotal-event-columns

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 17 | 0 |
| P1 Plan | 0 | primary | 0 | 21 | 0 |
| P2 Implement | 0 | primary | 12 | 720 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 44 | 0 |
| P4 Ship | 0 | primary | 33 | 2000 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- Scope: the fix between bundles 2 and 3 of the twentieth goal. An agent batch and **Tidy up** stack a pivotal event's stickies in its own column, so a hotspot linked to a pivotal event lines up with it (ADR-0204).
- Cause: ADR-0200 sent a pivotal event's stickies below into a clear column after it, in both `layoutBatch` and `planArrangement`. ADR-0202 then let the link reach into that column.
- Scope changes: none.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 2. `board-tools.test.ts` passed by seeded chance with the old assertion, so it now checks the pivotal column. A product version bump to 0.51.0 failed `product-version.test.ts`, so the product stays 0.50.0.
- Stops: the first agent stopped on purpose part way through P2. A second agent reviewed the diff, finished the tests, the docs, and the records, and shipped the run.
- CI: the webkit 1/2 job sat on a slow apt mirror for 21 minutes. A rerun of that job passed.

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
| code | inline | 3 | 0 |
| docs | inline | 1 | 0 |
