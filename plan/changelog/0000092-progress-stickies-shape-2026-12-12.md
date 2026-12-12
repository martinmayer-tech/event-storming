# Changelog (0000092-progress-stickies-shape, 12 DEC 2026)

**Feature:** Progress stickies shape
**Version:** 0.24.47 (sync-server 0.18.18)
**PR:** [#94](https://github.com/martinmayer-tech/event-storming/pull/94). The north-star skill sets the link in its post-merge commit.

## What changed

- The tutorial progress check refuses a record whose `start.stickies` list holds a value that is not an object. PUT answers 400 `invalid-body`.
- The sync-server contract, the OpenAPI spec, the agent guide, and the living docs state the rule. ADR-0108 records it.

## Why

The OpenAPI schema says each `start.stickies` item is an object. The server stored a list of numbers and strings, and canvas-web then dropped the record on load.

## Deviations

- Three older route tests sent a string start sticky. The run made each an object, so each test keeps its intent.

## Validation results

- The clean clone passed 1193 tests and skipped 1. Playwright passed 40.
- A probe against a real server showed 204 on the old code and 400 on the new code.

## Skipped phases

None.
