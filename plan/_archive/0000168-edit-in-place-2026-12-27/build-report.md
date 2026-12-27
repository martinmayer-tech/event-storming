# Build report - 0000168-edit-in-place

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 113 | 0 |
| P1 Plan | 0 | primary | 0 | 1 | 0 |
| P2 Implement | 0 | primary | 18 | 1128 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 80 | 0 |
| P4 Ship | 0 | primary | 1 | 66 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000168-edit-in-place

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 4.
- The CI Performance gate failed on the first push. Shadows on 2,000 stickies at 25% zoom raised the frame time by 57%. They now hide below 50% zoom with the labels, and draw as one mesh of one atlas under every sticky.
- The spec pressed Delete on a copy that the open Stickies panel covered. It now presses Enter on the button, as a keyboard user would.
- Stops: none.
- Inherited failures: none.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent left it alone.
- The agent ran Keycloak 26.4 on port 58080 in its own container, and removed it at the end.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here. CI runs all three browsers.
- Five local Playwright failures come from this machine. macOS Chromium opens a select's picker on ArrowDown. Three offline cases route port 1234, which the local stack doesn't use. The local sync server has no relay for voice.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 3 | 0 |

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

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
