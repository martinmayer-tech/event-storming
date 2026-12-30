# Build report - 0000198-export-snapshots

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 2 | 172 | 0 |
| P1 Plan | 0 | primary | 0 | 17 | 0 |
| P2 Implement | 0 | primary | 34 | 2042 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 10 | 633 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000198-export-snapshots

## Agent assessment

- Scope: bundle 4 of the twentieth goal. A team saves the board at a workshop step, opens a snapshot read-only, exports it, and compares two (ADR-0210).
- Scope changes: no compare against the live board, and no restore button. A person imports a snapshot's canvas file into a new board instead.
- Known limits: a snapshot keeps display names after a person leaves the board. Only CI runs the PostgreSQL store tests.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 9. A log line held a passive phrase, and a root list caused an import cycle. Routes were missing from the API docs, and a test used the wrong claim. Unused names failed eslint, and the app test used matchers the suite lacks. An input dropped a line break. Escape on a loading dialog closed the panel, and panel styles hid a label.
- Local Playwright: `snapshots.spec.ts` passed in Chromium on ports 1240 and 5180. CI passed every suite on three browsers on the first run.
- Screenshots: Playwright from the e2e package ran a local build on ports 1240 and 5180 through an untracked config copy, since removed.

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
