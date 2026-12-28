# Build report - 0000172-multi-select

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 227 | 0 |
| P1 Plan | 0 | primary | 0 | 14 | 0 |
| P2 Implement | 0 | primary | 8 | 525 | 0 |
| P3 Validate and Accept | 0 | primary | 8 | 517 | 0 |
| P4 Ship | 0 | primary | 25 | 1528 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000172-multi-select

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 227 | 0 |
| P1 Plan | 0 | primary | 0 | 14 | 0 |
| P2 Implement | 0 | primary | 8 | 525 | 0 |
| P3 Validate and Accept | 0 | primary | 8 | 517 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000172-multi-select

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 1. The row checkbox pushed each row's Delete button onto a second line. The label now takes the spare room.
- Plan change: the U1 change set carried the group action and checkbox code ahead of their tests. U2 and U3 folded into U1, and their ten tests passed on the first run with no RED marker of their own. The build log records this.
- Stops: none.
- Inherited failures: 19 Playwright tests fail on this machine on main too. They call port 1234, need the other stack's sign-in theme, or need fake media flags. CI runs them on its own stack.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent stopped nothing in it and started no container.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here.
- The agent ran no local perf pair. The CI Performance gate measures the change.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 1 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 0 |
| test | inline | 1 | 0 |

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
| test | inline | 1 | 0 |
