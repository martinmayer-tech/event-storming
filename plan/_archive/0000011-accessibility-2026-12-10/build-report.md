# Build report - 0000011-accessibility

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 3 | 239 | 0 |
| P1 Plan | 2 | primary | 6 | 360 | 1 |
| P2 Implement | 5 | primary | 29 | 1775 | 3 |
| P3 Validate and Accept | 3 | primary | 13 | 785 | 1 |
| P4 Ship | 0 | primary | 0 | 24 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- **Parallelism:**
  - P0 ran one research agent for the keyboard inventory and the axe baseline, with the baseline suite in the background.
  - P1 ran 2 writers in one batch: requirements and scope, and the ADR and execution plan.
  - P2 ran 5 agents in 3 batches. U2 and U3 ran in parallel, then U1 alone, then U4 and U5.
  - P3 ran verification, the security review, and the docs edit pass in parallel.
- **Self-corrections:** 2.
  - U1 added a Pixi render group after the outline shapes failed the frame-time gate at 1.188. Avoidable: P1 named the risk but planned no frame-time check before U1.
  - The lead restored the 800-word limit on the architecture overview after U5 raised it. Avoidable: the U5 brief did not say that word limits stay fixed.
- **Improvement suggestions:**
  - P1: when a unit changes drawing code, put a local `perf:ci` run in that unit's GREEN step.
  - P2: write e2e specs in a batch before the app code they test, so each spec fails first. U4 could only mark RED on a missing package.
  - P2: a docs unit brief should state that manifest limits stay fixed, and that each quirk ID goes in the quirks file too.
- **Stops:** none. No `Rework:` line.
- **Hook blocks:** the build-log script refused one line of 26 words. It reran shorter.
- **Inherited failures:** none.
- **Backlog:** none filed. S-001 (a held arrow key sends about 30 updates a second) stays accepted at low.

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
| code | primary | 4 | 0 |
| content | primary | 1 | 0 |
