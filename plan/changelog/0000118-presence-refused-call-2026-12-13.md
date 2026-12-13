# Changelog (0000118-presence-refused-call, 13 DEC 2026)

**Feature:** Presence refused call
**Version:** 0.24.73 (sync-server 0.18.28)
**PR:** [#120](https://github.com/martinmayer-tech/event-storming/pull/120). The north-star skill sets the link in its post-merge commit.

## What changed

- The canvas API runs the viewer `read-only` check and the person-only check before it marks presence. ADR-0134 records the choice.
- The sync-server contract, the agent API guide, and the living docs state the rule.

## Why

A viewer agent that got 403 on every call showed as present for 60 s.

## Deviations

- The baseline run overlapped an agent database test run. One database test failed there and passed twice alone.

## Validation results

- The clean clone passed 1237 tests and skipped 1. Playwright passed 40.
- A real-server probe showed no presence after a 403.

## Skipped phases

None.
