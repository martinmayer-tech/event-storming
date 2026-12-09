# Build report - 0000006-sync-resilience

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 23 | 1401 | 1 |
| P1 Plan | 3 | primary | 5 | 342 | 1 |
| P2 Implement | 8 | primary | 28 | 1701 | 3 |
| P3 Validate and Accept | 3 | primary | 16 | 991 | 1 |
| P4 Ship | 0 | primary | 0 | 17 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000006-sync-resilience

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 23 | 1401 | 1 |
| P1 Plan | 3 | primary | 5 | 342 | 1 |
| P2 Implement | 8 | primary | 28 | 1701 | 3 |
| P3 Validate and Accept | 3 | primary | 16 | 991 | 1 |
| P4 Ship | 0 | primary | 0 | 17 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- **Parallelism:**
  - P0 ran the spike on one subagent while the agent drafted the brief.
  - P1 ran its writers in parallel.
  - P2 ran 8 agents in 3 batches. U3 ran after U2 because both edit `session.ts` and `main.tsx`. U7 ran last because it needs the page behaviour from U2 and U3.
  - P3 ran verification, the security review, and the docs edit pass in parallel.
- **Self-corrections:** 4.
  - U8 ran without a RED mark. Avoidable: the docs checks should run red before the docs land.
  - U5 read every sticky per update, which inflated burst p95 to 485 ms. Avoidable: the spike already ended samples on the map entry.
  - U7 trusted **Connected**, which shows before authentication ends. Not avoidable without a real browser run.
  - S-002: a first sync during sign-out wrote a new local copy after the clear. Avoidable: the design named the clear but not the live session.
- **Improvement suggestions:**
  - P1: for each "clear on event" rule, add a criterion for a write that lands during the clear.
  - P2: copy the spike's measurement method into the unit brief word for word.
  - P3: ask verification to list each displayed count after a reload, since that surfaced the unsynced-count deviation.
- **Stops:** none. One `Rework:` line:
  - REQ-002 (U3): sign-out now stops the session before it clears local copies (S-002).
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-002) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 1 |
| code | primary | 3 | 0 |
| docs | primary | 1 | 0 |
| test | primary | 4 | 0 |
