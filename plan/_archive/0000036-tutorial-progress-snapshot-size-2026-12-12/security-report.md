---
title: "Security Report - 0000036-tutorial-progress-snapshot-size"
summary: "Security review of the trimmed tutorial progress record."
---
# Security Report - 0000036-tutorial-progress-snapshot-size

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A stored `trimmed` flag from another browser changes the start snapshot | `src/canvas-web/src/tutorialProgress.ts`, `parseProgressRecord` | Low | The record belongs to the same person, and the flag only makes the panel take a fresh snapshot |
| A trimmed record could still reach the server cap | `src/canvas-web/src/tutorialProgress.ts`, `serverRecordOf` | Low | Without stickies the record held at most 135 bytes in the live run |

- Injection points: none new. `parseProgressRecord` reads the flag as a strict `true` and drops other fields.
- Credential handling: unchanged.
- Path traversal: none.
- Dependency risk: no new dependency.
- Data exposure: a trimmed record sends less canvas data to the server than before.

## Overall risk

Low. No critical or high finding.

## Risk register cross-check

- R-001 (old page): open, low. The pull runs once at page start.
- R-002 (unsynced snapshot): mitigated. The snapshot runs on open.
- R-003 (trimmed size): mitigated. 135 bytes at most in the live run.
