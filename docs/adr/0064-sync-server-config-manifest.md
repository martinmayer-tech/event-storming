---
title: "ADR 0064: Sync server configuration in its manifest"
summary: "The sync-server manifest names every setting as an Environment input, and a test keeps it and the contract table in step with the code."
status: "proposed"
component: "sync-server"
version: "0.18.3"
---
# ADR-0064 - Sync server configuration in its manifest

**Feature:** 0000048-sync-server-config-manifest
**Decided by:** agent
**Date:** 2026-12-12T06:48:20Z

## Context

The sync-server code reads 9 environment variables. Its manifest names only `ALLOWED_ORIGINS` and `TURN_SECRET`, in passing. The interface contract has a table of all 9. Nothing checks either list against the code. The agent-mcp manifest already lists its variables as an `Environment` input (ADR-0034).

## Decision

- The sync-server manifest gains an `Environment` contract input, as agent-mcp has. It names each variable with its default or rule.
- A test collects each `env.NAME` and `env["NAME"]` read in `src/`. The manifest input and the contract table must name the same set.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Add the list with no test | Smallest change | The list drifts when code adds a setting | Drift caused this feature |
| Read settings from one typed config module | One source in code | Moves code that works, with no change for operators | Larger than the need |
| Link the manifest to the contract table only | No repeated list | The manifest still names no setting | Operators read the manifest first |

## Consequences

- An operator finds every setting in the manifest and in the contract table.
- A change that adds a setting fails the test until both lists name it.

## Related ADRs

- ADR-0015 - related-to
- ADR-0034 - related-to
- ADR-0036 - related-to
