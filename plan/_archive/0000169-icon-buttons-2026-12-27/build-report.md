# Build report - 0000169-icon-buttons

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 4 | 241 | 0 |
| P1 Plan | 0 | primary | 0 | 1 | 0 |
| P2 Implement | 0 | primary | 15 | 948 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 42 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000169-icon-buttons

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 2.
- CI's keyboard spec compared board shots, and a focused zoom button's tooltip fell inside the shot. The shot now hides the tooltip.
- The home card's link read the card's words with no space between them. Spaces between the details now keep the words apart in its name.
- Stops: none.
- Inherited failures: none.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent left it alone.
- The agent ran Keycloak 26.4 on port 58080 in its own container, and removed it at the end.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here. CI runs all three browsers.
- Five local Playwright failures come from this machine. macOS Chromium opens a select's picker on ArrowDown. Four cases call port 1234, which the local stack doesn't use.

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
