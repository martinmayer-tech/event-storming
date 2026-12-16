# Changelog (0000126-firefox-canvas-tab-trap, 16 DEC 2026)

**Feature:** Firefox keyboard test order
**Version:** 0.24.76 (e2e 0.24.9)
**PR:** [#124](https://github.com/martinmayer-tech/event-storming/pull/124). The north-star skill sets the link in its post-merge commit.

## What changed

- `tabTo` in the keyboard test presses Shift+Tab for an earlier control and Tab for a later one. ADR-0138 records the choice.
- The Firefox `test.fail` from 0000123 is gone.

## Why

0000123 read a Firefox failure as a Tab trap on the Canvas view. A probe showed the Canvas view as the last tab stop. Headless Firefox does not wrap Tab, and the test relied on that wrap.

## Deviations

- The roadmap row kept its feature id and changed its title and outcome. No app change shipped.

## Validation results

- The full suite with the test database passed 1242 tests.
- Playwright in three engines passed 116 and skipped 4, with no expected failure.

## Skipped phases

None.
