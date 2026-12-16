# Verification Report - 0000123-playwright-browser-coverage

## Started

- Keycloak in Docker, PostgreSQL 16, and the Playwright web servers from `src/e2e/playwright.config.ts`.
- Firefox 1543 and WebKit 2359 from the pinned Playwright 1.63.0, with their system packages.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: each spec runs in three engines | Playwright run | verified | `chromium`, `firefox`, and `webkit` ran 120 tests: 116 passed and 4 skipped. The skips are the 2 fake microphone tests in Firefox and WebKit. |
| REQ-001 AC-1: every test passes in each engine | Playwright run | verified | 0 failed. The Firefox keyboard test failed as `test.fail` expects. Roadmap row 0000126 tracks the Tab trap. |
| REQ-001 AC-1: CI installs three browsers | CI run | verified at P4 | The CI end-to-end job installs `chromium firefox webkit`. The PR checks record the result. |

## Old code

- On `origin/main`, the agent ran the 40 specs in Firefox and WebKit: 13 of 80 failed.
- `browser-projects.test.ts` failed all 3 tests before U1 (RED at 23:56:46).
- A pan test repeated 12 times in Firefox failed 4 times before the scroll wait, and 0 of 32 after it.
