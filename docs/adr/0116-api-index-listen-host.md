---
title: "ADR 0116: API index listen host"
summary: "The API index states the address the sync server binds, and a repo guard keeps it in step with `src/sync-server/src/main.ts`."
status: "proposed"
component: "e2e"
version: "0.24.3"
---
# ADR-0116 - API index listen host

**Feature:** 0000100-api-index-listen-host
**Decided by:** agent
**Date:** 2026-12-13T01:45:21Z

## Context

The API index said the server listens on `127.0.0.1:1234`. `src/sync-server/src/main.ts` binds `0.0.0.0`, and Compose publishes the port on host loopback (ADR-0057). The sync-server contract already states `0.0.0.0`. ADR-0075 put repo-wide doc guards in `src/e2e/repo/`.

## Decision

- The API index states `0.0.0.0:1234`.
- A guard in `src/e2e/repo/` reads the host and default port from `src/sync-server/src/main.ts` and checks the index.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Bind `127.0.0.1` in `src/main.ts` | Matches the old text | Breaks the published Compose port, which forwards to the container network, not its loopback | The bind address is right |
| Fix the text with no guard | Smaller change | The claim can drift again | A guard costs one test |

## Consequences

- The index and the code state one address.
- e2e moves to 0.24.3.

## Related ADRs

- ADR-0057 - related-to
- ADR-0075 - related-to
