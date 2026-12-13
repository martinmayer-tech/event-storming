# Changelog (0000097-web-display-name-code-points, 13 DEC 2026)

**Feature:** Web display name code points
**Version:** 0.24.52 (canvas-web 0.24.30)
**PR:** [#99](https://github.com/martinmayer-tech/event-storming/pull/99). The north-star skill sets the link in its post-merge commit.

## What changed

- `displayName` cuts the `preferred_username` at 64 code points, not 64 UTF-16 units.
- The canvas-web contract names the unit. ADR-0113 records the rule.

## Why

The user menu showed 32 of 40 emoji, while presence showed all 40. A cut inside a surrogate pair also left a broken character.

## Deviations

- None.

## Validation results

- The clean clone passed 1198 tests and skipped 1. Playwright passed 40.
- A probe showed the menu name now equals the server presence name.

## Skipped phases

None.
