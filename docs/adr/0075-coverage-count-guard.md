---
title: "ADR 0075: Coverage count guard"
summary: "An e2e test checks that each component coverage doc adds up and lists every test file."
status: "proposed"
component: "e2e"
version: "0.24.2"
---
# ADR-0075 - Coverage count guard

**Feature:** 0000059-canvas-web-coverage-counts
**Decided by:** agent
**Date:** 2026-12-12T10:18:43Z

## Context

Each component keeps its test counts in `docs/test-coverage.md`. Four of the five docs had drifted. A split disagreed with its total, a total disagreed with its rows, or a test file had no row. No check compared them.

## Decision

- A new e2e Vitest file, `repo/coverage-counts.test.ts`, reads every `src/*/docs/test-coverage.md`.
- It checks that each table's file rows sum to its Total row.
- It checks that Unit plus Integration equals the doc's first Total, where the doc gives both.
- It checks that every test file under the component has a row.
- It reads the docs only and writes nothing.
- In `sync-server`, every case outside the prose unit list counts as integration.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Fix the counts only | No new code | The counts drift again with the next test | The drift came from the missing check |
| Count each suite in the check | Confirms each per-file count | The check would run every suite | Too slow for a docs check |
| Add the check to the pack `docs-check` script | Runs in every repo | The pack does not know this table shape | The shape belongs to this repo |

## Consequences

- A test file with no row or a stale total fails the e2e Vitest suite.
- A per-file count can still drift while the sums match.
- e2e moves to 0.24.2.

## Related ADRs

- ADR-0064 - related-to
