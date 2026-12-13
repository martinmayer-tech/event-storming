---
title: "Security Report - 0000104-web-subject-utf8-decode"
summary: "Security review of the canvas-web subject decode fix."
---
# Security Report - 0000104-web-subject-utf8-decode

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The client reads an unverified token payload | `src/canvas-web/src/localStore.ts:72` | Low | The subject only names a local database. The server verifies every token. |
| Bad UTF-8 in a payload | `src/canvas-web/src/localStore.ts:82` | Low | `TextDecoder` replaces bad bytes, and the 255 cap still holds |

## Areas checked

- Injection points: the subject passes through `encodeURIComponent` before it names a database.
- Credential handling: the token stays in memory. No log holds the subject.
- Path traversal: none. IndexedDB names are not paths.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. See the second finding.
