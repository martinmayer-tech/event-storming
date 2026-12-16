---
title: "Discovery - 0000123-playwright-browser-coverage"
summary: "Raw findings before the self-check for Playwright browser coverage."
---
# Discovery - 0000123-playwright-browser-coverage

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000121 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #122 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.74`. e2e `0.24.7`.
- `src/e2e/playwright.config.ts` holds one project, `chromium`. CI installs Chromium only, in `.github/workflows/ci.yml:64` and `:95`.
- The human allowed `cdn.playwright.dev` and `playwright.download.prss.microsoft.com`, so the agent installed Firefox 1543 and WebKit 2359.
- A probe ran all 40 specs in Firefox and WebKit: 67 passed and 13 failed. No failure came from the app.
- The voice spec and the tutorial spec set Chromium fake media flags at file level. WebKit refuses the flags at launch, so 7 WebKit tests failed there.
- Firefox refuses the `microphone` permission: 2 voice tests.
- `context.setOffline(true)` fires the offline event in each engine. Only Chromium also closes open WebSockets. In Firefox and WebKit the edits synced, and the offline test read 0 unsynced changes: 2 tests.
- The keyboard test opens the viewer in a second window. Firefox then moves focus away from the owner window, so Tab never reaches **Phase**: 1 test.
- The pan test drags from a fractional canvas corner. Firefox moved the view by 0.8 px on a drag with no vertical move: 1 test.
- Backlog: empty.
- Repo instructions: none.
