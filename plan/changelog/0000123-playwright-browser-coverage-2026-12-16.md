# Changelog (0000123-playwright-browser-coverage, 16 DEC 2026)

**Feature:** Playwright browser coverage
**Version:** 0.24.75 (e2e 0.24.8)
**PR:** [#123](https://github.com/martinmayer-tech/event-storming/pull/123). The north-star skill sets the link in its post-merge commit.

## What changed

- The Playwright config runs the suite in Chromium, Firefox, and WebKit. CI installs all three. ADR-0137 records the choice.
- Only the Chromium project sets the fake media flags. The two fake microphone tests skip in Firefox and WebKit.
- The offline test also cuts the socket, the keyboard test brings its window to the front, and the pan test waits for a still canvas.

## Why

A Firefox or Safari fault could reach main unseen. The first Firefox run found one: Tab stays on the Canvas view.

## Deviations

- The Firefox keyboard test carries `test.fail` until roadmap row 0000126 fixes the Tab trap.
- The pan test waits for a still canvas. The design named whole pixels only.
- The design gained `.github/workflows/` and `README.md` paths at P0, and the living docs unit gained the registry and the graph.

## Validation results

- The full suite with the test database passed 1242 tests.
- Playwright in three engines passed 116 and skipped 4.

## Skipped phases

None.
