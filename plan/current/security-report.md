---
title: "Security Report - 0000096-export-sticky-cap"
summary: "Security review of dropping the canvas file sticky count cap."
---
# Security Report - 0000096-export-sticky-cap

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| One import can now write about 40,000 tiny stickies. | `src/board-model/src/canvasJson.ts:24` | Low | The 5 MB file cap bounds the parse, and import writes batches of 250 |

## Areas checked

- Injection points: none new. The parser keeps every field check.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.
- Resource use: the import route keeps its 5 MiB body cap, and the parser keeps its 5,242,880-character cap.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Import batches stay under 1 MiB, and the file cap bounds the count.
