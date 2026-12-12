---
title: "Security Report - 0000066-far-sticky-export"
summary: "Security review of the export coordinate clamp."
---
# Security Report - 0000066-far-sticky-export

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| An export can differ from `GET /stickies` for an older far sticky. | `src/board-model/src/canvasJson.ts` | Low | Accepted. The contract, `openapi.yaml`, and `agent-api.md` state the clamp. |

## Areas checked

- Injection points: none. The clamp compares numbers only.
- Credential handling: unchanged. The probe used local test keys and printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The export holds the same fields.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted, as the finding states.
