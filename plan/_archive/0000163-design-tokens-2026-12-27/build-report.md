# Build report - 0000163-design-tokens

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 10 | 650 | 0 |
| P1 Plan | 0 | primary | 0 | 1 | 0 |
| P2 Implement | 0 | primary | 0 | 2 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 1 | 0 |
| P4 Ship | 0 | primary | 0 | 19 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000163-design-tokens

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 4.
- The first CI run failed the security-headers spec. Vite had inlined small font files as data URLs, which the policy blocks. The build now inlines no `woff2` file.
- The second CI run failed the production rehearsal. It still filled the add form on the page, so it now opens the dialog first.
- Stops: none.
- Inherited failures: none.
- The run logged P0 to P2 in one pass after the code was written, so their wall clocks read near zero. P2 took about 10 minutes.
- The local Playwright specs did not run, because the shared Docker stack belongs to another checkout. CI runs them on the pull request.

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
| code | inline | 2 | 0 |
