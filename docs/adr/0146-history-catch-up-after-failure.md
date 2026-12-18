---
title: "ADR 0146: History catch-up after a failed load"
summary: "A successful catch-up sets the History panel to ready."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0146 - History catch-up after a failed load

**Feature:** 0000131-history-catch-up-after-failure
**Decided by:** agent
**Date:** 2026-12-18T01:48:34Z

## Context

The History panel reads newer pages when the link returns (ADR-0070, ADR-0095). That catch-up updates rows and the cursor, but not the panel state. After a failed first load, the alert stays and Load older stays hidden.

## Decision

- A catch-up that succeeds sets the panel state to ready, in both its paths.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Rerun the first load on reconnect | One load path | Drops the catch-up gap rules | ADR-0095 already bounds the reads |
| Hide the alert while rows show | No state change | Load older still depends on the state | It leaves paging broken |

## Consequences

**Positive:**
- The panel recovers once the link returns.

**Negative:**
- None.
