---
title: "Security Report - 0000060-chat-seq-reset-after-restart"
summary: "Security review of the chat reset after a restart."
---
# Security Report - 0000060-chat-seq-reset-after-restart

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A forged push could clear the panel's rows by reusing a shown `seq` with another time. | `src/canvas-web/src/ChatPanel.tsx:43` | Low | Mitigated. Only the sync server sends the push, over the signed-in socket. The panel then lists chat from the server, which restores the real rows. |
| Each reset push adds one list request. | `src/canvas-web/src/ChatPanel.tsx:94` | Low | Mitigated. The server rate-limits sends per actor, so resets cannot outpace them. |

## Areas checked

- Injection points: none. Text still renders as text, never as HTML.
- Credential handling: unchanged. The list request uses the session token as before.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The panel shows only messages the server sends.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Within one server run a lower `seq` has an earlier `at`, so a pan never marks a reset. A false reset only reloads the list.
