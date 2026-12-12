---
title: "Security Report - 0000063-text-length-code-points"
summary: "Security review of the text length fix."
---
# Security Report - 0000063-text-length-code-points

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The **Agent name** field no longer caps typing, so a person can type a long name. | `src/canvas-web/src/SharePanel.tsx:98` | Low | Mitigated. **Add agent** refuses it before any request, and the server pattern caps it at 64 code points. |
| The `send_chat` schema no longer carries `maxLength`. | `src/agent-mcp/src/tools/chat.ts:47` | Low | Mitigated. The tool refuses over-limit text before any request. The server check and its body cap still apply. |

## Areas checked

- Injection points: none. The names and texts still pass the server checks, and React escapes them on the page.
- Credential handling: unchanged. The probe printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The description names the limit, and the tool refuses longer text.
- R-002: mitigated. **Add agent** names the limit and sends nothing.
