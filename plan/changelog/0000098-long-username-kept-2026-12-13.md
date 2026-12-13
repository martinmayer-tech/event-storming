# Changelog (0000098-long-username-kept, 13 DEC 2026)

**Feature:** Long username kept
**Version:** 0.24.53 (sync-server 0.18.21)
**PR:** [#100](https://github.com/martinmayer-tech/event-storming/pull/100). The north-star skill sets the link in its post-merge commit.

## What changed

- The token verifier keeps a `preferred_username` of any length. The 8,192-character token cap bounds it.
- `personName` still cuts the name to 64 code points. The contract, README, and living docs name the unit. ADR-0114 records the rule.

## Why

A username over 255 UTF-16 units read as no username. Presence then showed "Person" and a subject prefix in place of the name.

## Deviations

- The README stated the name cut, so the design added `README.md` to its component paths during P2.

## Validation results

- The clean clone passed 1199 tests and skipped 1. Playwright passed 40.
- A probe against a real server showed the fallback on the old code and the cut name on the new code.

## Skipped phases

None.
