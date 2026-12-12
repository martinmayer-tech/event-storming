---
title: "Security Report - 0000087-memory-canvas-unload"
summary: "Security review of the memory document store."
---
# Security Report - 0000087-memory-canvas-unload

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Memory mode keeps each canvas state until a restart, so memory grows with each canvas | `src/sync-server/src/storage.ts:87` | Low | Memory mode serves development and the browser suites. Production uses PostgreSQL. The contract states it. |

## Areas checked

- Injection points: none new. The store keys a map by the canvas id, which `onConnect` checks against `^[a-z0-9-]{1,64}$`.
- Credential handling: none touched.
- Path traversal: none. The store writes no file.
- Dependency risk: none. `@hocuspocus/extension-database` was already a dependency.
- Data exposure: none new. The logs carry the canvas id and a byte count only.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. Memory mode is not for production.
- R-002: mitigated. The full suite passed 1182 tests.
