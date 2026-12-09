# Build report - 0000005-human-auth

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 4 | 252 | 1 |
| P1 Plan | 2 | primary | 3 | 215 | 2 |
| P2 Implement | 7 | primary | 32 | 1953 | 4 |
| P3 Validate and Accept | 3 | primary | 895 | 53710 | 1 |
| P4 Ship | 0 | primary | 0 | 15 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- **Parallelism:**
  - P1 ran its writers in parallel.
  - P2 ran 7 units on subagents in 4 parallel batches. U2 ran alone, because every later unit built on its auth and access code.
  - P3 ran verification, the security review, and the docs edit pass in parallel.
- **Self-corrections:** 4.
  - U4 auth logic landed with its test in one step and no RED run. Avoidable: the unit skipped the TDD order.
  - Keycloak brute-force protection locked out rapid test sign-ins. Not avoidable without a real run.
  - S-001: a removal during the role lookup missed the connection. Avoidable: the design named connection closure but not the lookup window.
  - The open **Share** panel left the viewport for a short canvas id. Avoidable: no check ran the panel with a short id.
- **Improvement suggestions:**
  - P1: for each "close on change" rule, add a criterion for a change that lands during the check.
  - P2: give each UI unit a layout check at the smallest likely content, such as a short id.
  - P3: brief the verification agent to resume from a saved state, so a container restart costs less.
- **Stops:** none. The usage limit paused P3 at 06:31, and the run resumed at 21:10 after a container restart. Two `Rework:` lines:
  - REQ-004 (U2): S-001, a removal during the role lookup missed the connection.
  - REQ-004 (U5): the Share panel opened off-screen for a short canvas id.
- **Inherited failures:** none. The baseline `import-sync` failure no longer occurs after U0.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 2 (REQ-004) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | primary | 4 | 2 |
| config | inline | 1 | 0 |
| docs | primary | 1 | 0 |
| test | inline | 1 | 0 |
| test | primary | 2 | 0 |
