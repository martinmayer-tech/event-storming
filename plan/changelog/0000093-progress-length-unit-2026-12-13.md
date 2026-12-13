# Changelog (0000093-progress-length-unit, 13 DEC 2026)

**Feature:** Progress length unit
**Version:** 0.24.48 (sync-server 0.18.19)
**PR:** [#95](https://github.com/martinmayer-tech/event-storming/pull/95). The north-star skill sets the link in its post-merge commit.

## What changed

- The tutorial progress check counts the step id and each event name in code points. The limits stay 64 and 32.
- The sync-server contract, the OpenAPI spec, the agent guide, and the living docs name the unit. ADR-0109 records it.

## Why

JSON Schema counts `maxLength` in code points. The server counted UTF-16 code units, so a step id of 40 emoji fit the schema and got 400.

## Deviations

- None.

## Validation results

- The clean clone passed 1194 tests and skipped 1. Playwright passed 40.
- A probe against a real server showed 400 on the old code and 204 on the new code.

## Skipped phases

None.
