---
title: "Security Report - 0000047-canvas-file-round-trip"
summary: "Security review of the canvas file round trip."
---
# Security Report - 0000047-canvas-file-round-trip

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The page now reads files up to 15 MiB before the character check | `src/canvas-web/src/CanvasJsonControls.tsx:71` | Low | Mitigated. The bound stays finite. `parseCanvasJson` refuses more than 5 MiB characters before `JSON.parse`. |
| Each export holds its blob for 40 s | `src/canvas-web/src/CanvasJsonControls.tsx:57` | Low | Mitigated. The blob holds only the canvas the person can already read, and the revoke frees it. |

## Areas checked

- Injection points: none new. The download name stays `{canvasId}.json`, and the canvas id pattern allows only lower-case letters, digits, and hyphens.
- Credential handling: no change. The file holds no token.
- Path traversal: none. The browser chooses where to save.
- Dependency risk: none. No package changed.
- Data exposure: none. The export holds what it held before.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: open. Firefox and Safari stay untested in this container.
- R-002: mitigated by the finite bound and the character check.
