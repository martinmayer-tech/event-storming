# Build report - 0000228-board-invite-email

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 5 | 319 | 0 |
| P1 Plan | 0 | primary | 4 | 292 | 0 |
| P2 Implement | 0 | primary | 25 | 1539 | 0 |
| P3 Validate and Accept | 1 | primary | 24 | 1459 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000228-board-invite-email

## Agent assessment

- Scope: seven requirements in five units. Board guests, invite delivery, resend, agent invites, promotion, the browser spec, and the guides.
- Scope changes: on 2027-01-01 the human set the guest rules and the promotion during P0. The brief and ADR-0231 quote both.
- Parallelism: none. Units U1 to U5 ran in one context, one after another, because U2 to U4 each build on the one before. One subagent ran the docs edit pass.
- Self-corrections: 1 CI cycle with 3 fixes. The axe name mismatch was avoidable with a local Team page check that held a guest. The PostgreSQL expectation was avoidable with a local database. The rehearsal order surfaced only in the full stack.
- Stops: none.
- Rework lines:
  - REQ-001 (U3): the **Make team member** button's name lacked its visible text.
  - REQ-004 (U2): the PostgreSQL sharing test needed `team: null`.
  - REQ-002 (U4): the rehearsals had to add bob before the invite.
  - REQ-007 (U5): the product version trailed the canvas-web bump.
- Inherited failures: none.
- Improvement for P1: list the rehearsals in the test impact scan whenever a change alters what an invite does.
- Improvement for P2: run the PostgreSQL suites locally when a route's answer changes shape.
- Known limits: the live realm lacks `board-guest` until the human runs `team-setup.sh`. Until then, an invite to a new address reads `create-failed`.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-001) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 4 | 3 |
| content | inline | 1 | 1 |
| unclassified | unclassified | 0 | 1 |
