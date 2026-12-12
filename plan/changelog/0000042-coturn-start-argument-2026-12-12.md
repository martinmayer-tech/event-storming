# Changelog (0000042-coturn-start-argument, 12 DEC 2026)

**Feature:** coturn start argument
**Version:** 0.24.1 (e2e 0.24.1)
**PR:** [#44](https://github.com/martinmayer-tech/event-storming/pull/44). The north-star skill sets the link in its post-merge commit.

## What changed

- Both Compose files start coturn with `-c /dev/null` in place of `-n`.
- coturn no longer logs `ERROR: CONFIG: Unknown argument:` with an empty name at start.
- The two warnings about a missing `turnserver.conf` also go.
- A new file test checks both coturn commands.
- ADR-0057 records the decision.

## Why

coturn 4.6.3 logged a false error at every start. An operator could not tell it from a real fault.

## Deviations

- None.

## Validation results

- The clean clone passed 1049 tests and skipped 1. Playwright passed 40.
- The base coturn and the production override both started with no error and answered a STUN binding request.

## Skipped phases

None.
