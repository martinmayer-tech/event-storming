# Build report - 0000123-playwright-browser-coverage

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 6 | 363 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 24 | 1442 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 2 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000123-playwright-browser-coverage

## Agent assessment

- **Parallelism:** the baseline ran beside the Firefox and WebKit probe.
- **Self-corrections:** 2.
  - `pkill -f vite` also stopped the baseline's `vitest` workers. Avoidable: match the Vite flag `--port`.
  - The config test read `browserName` where Playwright device presets set `defaultBrowserType`. Avoidable: read the preset first.
- **Improvement suggestions:**
  - P2: repeat a new-engine spec several times before trusting one pass.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), the pan test drifted in Firefox.
- **Inherited failures:** none.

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
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |
