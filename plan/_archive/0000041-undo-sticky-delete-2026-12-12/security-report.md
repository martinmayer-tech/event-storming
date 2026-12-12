---
title: "Security Report - 0000041-undo-sticky-delete"
summary: "Security review of the sticky delete undo."
---
# Security Report - 0000041-undo-sticky-delete

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A viewer could try a restore through the keys | `src/canvas-web/src/CanvasPage.tsx:310` | Low | The page adds no key listener when read-only and hides the button. The server refuses viewer writes. |
| The undo stack grows for the whole visit | `src/canvas-web/src/deleteUndo.ts:47` | Low | Not mitigated. Each entry holds one sticky. A reload clears it (A-001). |

## Areas checked

- Injection points: none new. The live region renders the sticky label as React text.
- Credential handling: no change.
- Path traversal: none.
- Dependency risk: none. `Y.UndoManager` ships in the `yjs` package already in use.
- Data exposure: none. The stack stays in memory and holds only stickies the person could already read.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (Ctrl+Z in a field): mitigated. `isTextField` at `src/canvas-web/src/deleteUndo.ts:20` skips fields. The browser run confirmed it.
- R-002 (server refuses the restore): mitigated. Browser B received the restore.
- R-003 (viewer restores): mitigated. See the first finding.
