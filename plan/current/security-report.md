---
title: "Security Report - 0000093-progress-length-unit"
summary: "Security review of the code point count in the progress check."
---
# Security Report - 0000093-progress-length-unit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A step id may now hold up to 128 UTF-16 units. The 256 KiB body cap still bounds every string. | `src/sync-server/src/tutorialProgress.ts:63` | Low | Body cap (ADR-0045) |

## Areas checked

- Injection points: none new. The count reads the parsed body and builds no query.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The refusal stays the same 400 `invalid-body`.
- Resource use: `Array.from` runs only on strings already under the body cap.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. canvas-web drops an unknown step id on load.
