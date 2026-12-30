# Build report - 0000205-formats-that-guide

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 14 | 0 |
| P1 Plan | 0 | primary | 0 | 14 | 0 |
| P2 Implement | 0 | primary | 28 | 1686 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 10 | 658 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000205-formats-that-guide

## Agent assessment

- Scope: bundle step 2e of the twentieth goal. Each workshop format guides people and agents with its own steps, grammar legend, and hints from board data. The Guide panel offers the next format, and only a person switches it (ADR-0207).
- Scope changes: none. The Big Picture guide leaves out three facilitator steps that leave no mark on the board, as ADR-0207 records.
- Known limits: a board carried over from Big Picture may never meet the strict checks of the later formats, so the owner ticks those steps. Pairing by distance can pair stickies that belong apart.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 3. A P0 log line used a passive verb. The Guide button's name took in its hidden progress text. The next format offer sat below the fold with an unreadable button.
- Test order: the U2 panel test followed the component in one pass, so its RED run failed on the dock button before the panel joined the page.
- Screenshots: Playwright from the e2e package ran a local build on ports 1240 and 5180, with the local Keycloak for sign-in.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 3 | 0 |
| docs | inline | 1 | 0 |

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
| docs | inline | 1 | 0 |
