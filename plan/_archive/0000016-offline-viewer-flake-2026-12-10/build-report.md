# Build report - 0000016-offline-viewer-flake

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 34 | 0 |
| P1 Plan | 0 | primary | 0 | 8 | 0 |
| P2 Implement | 0 | primary | 7 | 438 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 16 | 0 |
| P4 Ship | 0 | primary | 0 | 3 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000016-offline-viewer-flake

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 34 | 0 |
| P1 Plan | 0 | primary | 0 | 8 | 0 |
| P2 Implement | 0 | primary | 7 | 438 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 16 | 0 |
| P4 Ship | 0 | primary | 0 | 3 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.
- CI duration: not measured.

## Agent assessment

- **Parallelism:** none. The light run held one unit, so every phase ran in the agent's own context.
- **Self-corrections:** 1.
  - The first wait expected role `owner`, but the session stores an owner as `editor`. Avoidable: `lastRoleFromScope` in `session.ts` names the two stored roles.
- **Improvement suggestions:**
  - P3: run new browser specs under load, such as 16 repeats at 8 workers, before they ship. The 0000006 race would have shown there.
- **Stops:** none. No `Rework:` line.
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
| code | inline | 1 | 0 |
