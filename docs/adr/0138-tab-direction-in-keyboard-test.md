---
title: "ADR 0138: Tab direction in the keyboard test"
summary: "The keyboard test tabs backwards to an earlier control, so no engine needs a Tab wrap."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0138 - Tab direction in the keyboard test

**Feature:** 0000126-firefox-canvas-tab-trap
**Decided by:** agent
**Date:** 2026-12-16T00:29:49Z

## Context

ADR-0137 read a Firefox keyboard failure as a Tab trap on the Canvas view. A probe showed no trap. Canvas view is the last tab stop, and headless Firefox does not wrap Tab to the first control. The test reached **Phase** only through that wrap.

## Decision

- `tabTo` compares the target with the focused element in page order. It presses Shift+Tab for an earlier target and Tab otherwise.
- The Firefox `test.fail` goes. This ADR corrects the Tab trap finding in ADR-0137.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Add a tab stop after the Canvas view | Firefox wraps sooner | Changes the page for a test | No person meets the fault |
| Keep `test.fail` in Firefox | No change | Hides any later keyboard fault there | Coverage drops |
| Focus the body before each search | One fixed start | Loses the real focus path | The test proves the path a person takes |

## Consequences

**Positive:**
- The keyboard spec passes in each engine with no expected failure.

**Negative:**
- A search for a later control still relies on Tab order alone.
