# Build report - 0000152-miro-smooth-ui

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 0 | 35 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 30 | 1821 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 0 | 35 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000152-miro-smooth-ui

## Agent assessment

- Scope: bundles 5 and 6 of the twentieth goal. Row 0000152 closes on the eighteenth goal's work, and row 0000201 adds token status, rotation, and renewal (ADR-0211).
- Scope changes: the human asked for bundles 5 to 8 on one branch and one PR. So this run holds no PR, and the parent archives it with the others.
- Known limits: the Stickies panel form keeps its X and Y fields as the keyboard and no-WebGL fallback. A rotate keeps the token's issue time.
- Parallelism: one Explore agent checked each 0000152 point against the app and the ADRs. The lead built every unit inline.
- Self-corrections: 9. Two tests read rows in store order, and one expected a scope the board route never sends. Escape left a dialog open in a spec, and a heading kept panel padding. One staging patch came out empty, and the docs used the word new and passed three limits. Prose-check found a long sentence and a passive phrase, and a snapshots test proved flaky.
- Local Playwright: `token-renewal.spec.ts` REQ-003 passed in Chromium on ports 1240 and 5180. REQ-004 needs the team directory, which the local Keycloak lacks, so it runs in CI.
- Screenshots: Playwright ran a local build on ports 1240 and 5180 through an untracked config copy, since removed. One list answer marked a live token as expired, and the team routes answered from fixtures. Every secret field shows masked.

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
| code | inline | 4 | 0 |
| docs | inline | 1 | 0 |
