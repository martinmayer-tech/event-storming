# Changelog (0000108-email-subject-code-points, 13 DEC 2026)

**Feature:** Email and subject code point limits
**Version:** 0.24.63 (sync-server 0.18.24, canvas-web 0.24.32)
**PR:** [#110](https://github.com/martinmayer-tech/event-storming/pull/110). The north-star skill sets the link in its post-merge commit.

## What changed

- The sync server counts email and token subject limits in code points. ADR-0124 records the rule and amends ADR-0120.
- The browser token check counts the subject limit in code points.
- The OpenAPI spec, both contracts, and the agent API guide state the rule.

## Why

The code counted UTF-16 units, but the JSON Schema and the database count code points. A valid email or subject with emoji or other astral characters got a refusal.

## Deviations

None.

## Validation results

- The clean clone passed 1217 tests and skipped 1. Playwright passed 40.
- A real-server probe showed an invite of 135 code points gets 200, and a subject of 200 code points passes the token check.

## Skipped phases

None.
