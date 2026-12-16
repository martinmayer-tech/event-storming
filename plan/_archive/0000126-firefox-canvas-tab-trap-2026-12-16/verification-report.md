# Verification Report - 0000126-firefox-canvas-tab-trap

## Started

- Keycloak in Docker and the Playwright web servers from `src/e2e/playwright.config.ts`, in Chromium, Firefox, and WebKit.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: keyboard test in each engine | Playwright run | verified | The keyboard spec passed 12 of 12 across three engines and 2 repeats. The full run passed 116 and skipped 4, with no `test.fail`. |
| REQ-001 AC-1: no pointer or fill call | Playwright run | verified | The source guard test passed in each engine. |
| No keyboard trap in the app | Browser probe | verified | Focus on Canvas view in Firefox, then 3 Tab presses: no handler cancelled a key, and the page held no later tab stop. |

## Old code

- With `test.fail` removed and the old `tabTo`, the Firefox run failed at **Phase** (RED at 00:30:01).
