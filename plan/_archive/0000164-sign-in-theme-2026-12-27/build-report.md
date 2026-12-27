# Build report - 0000164-sign-in-theme

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 12 | 720 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 0 | 8 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 245 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000164-sign-in-theme

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 3.
- The first walk showed each info page title twice, so `info.ftl` now states the message once and lists the next steps.
- The set-password page showed a warning that repeated its lede. The page now hides that warning.
- The broken-link page repeated its title in its message. The message now names the problem.
- Stops: none.
- Inherited failures: none.
- The run logged P0 to P2 after the theme worked, so their wall clocks read near zero. P2 took about 15 minutes.
- The local Playwright run covered Chromium only, because this machine lacks the Firefox and WebKit builds. CI runs all three.
- The agent used Keycloak containers of its own on ports 18164 and 18166, and Mailpit on 18165. It left the shared Docker stack alone.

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
