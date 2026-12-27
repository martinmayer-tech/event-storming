# Build report - 0000167-board-chrome

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 17 | 1065 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 30 | 1806 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 22 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000167-board-chrome

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 6.
- The rail named its buttons with no space between "Add" and the kind. A visible span now holds both words.
- The user menu and the share dialog sat under the side column. The top bar now stacks above it.
- Focus scrolled the clipped board by 3 px, which moved the canvas under the pointer. The board now uses `overflow: clip`.
- axe-core caught the side panel's text mid-fade. The panel now slides without a fade.
- Stops: none.
- Inherited failures: none.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent left it alone.
- The agent ran Keycloak 26.4 on port 58080 in its own container, and removed it at the end.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here. CI runs all three browsers.
- Three local Playwright failures come from this machine. macOS Chromium opens a select's picker on ArrowDown. Two pages with WebGL canvases slow each click check to about 230 ms. The local sync server has no relay for voice.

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

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 3 | 0 |
