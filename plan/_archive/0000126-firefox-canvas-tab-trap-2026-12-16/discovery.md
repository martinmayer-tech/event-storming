---
title: "Discovery - 0000126-firefox-canvas-tab-trap"
summary: "Raw findings before the self-check for the Firefox keyboard test order."
---
# Discovery - 0000126-firefox-canvas-tab-trap

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000123 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #123 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.75`. e2e `0.24.8`.
- 0000123 marked the Firefox keyboard test with `test.fail`, as a Tab trap on the Canvas view.
- A probe focused the Canvas view in Firefox and pressed Tab 3 times. No handler cancelled a key, and the page held no tab stop after the Canvas view.
- Canvas view is the last tab stop on the page. Chromium wraps Tab to the first control. Headless Firefox under Playwright keeps focus there.
- A person in Firefox moves from the last control to the browser toolbar, then back to the page. No keyboard trap exists.
- `tabTo` in `src/e2e/tests/keyboard.spec.ts` presses Tab forward only. **Phase** comes before Canvas view, so the test needs a wrap to reach it.
- Backlog: empty.
- Repo instructions: none.
