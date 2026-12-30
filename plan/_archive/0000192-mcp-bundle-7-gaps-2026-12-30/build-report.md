# Build report - 0000192-mcp-bundle-7-gaps

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 10 | 0 |
| P1 Plan | 0 | primary | 0 | 32 | 0 |
| P2 Implement | 0 | primary | 23 | 1408 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 26 | 0 |
| P4 Ship | 0 | primary | 25 | 1556 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- Scope: the twentieth goal took the seven open backlog entries into five bundles (ADR-0201). This run shipped the goal setup and row 0000192.
- The agent checked each of the four gaps again on the code after ADR-0200. All four still reproduced, so each has a fix and a test (ADR-0202).
- Scope changes: REQ-004 AC-4 dropped the summary count of moves, since no route returns move records.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 3. A pivotal test first expected a later event in another lane to stay put, though time order moves it. A test read the wrong docs path. eslint found an unused import.
- Stops: none.
- The agent ran no local Playwright suite. The only visible change is the History row of an agent's tidy, which a canvas-web test covers. CI ran every browser.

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
| code | inline | 5 | 0 |
| docs | inline | 1 | 0 |
