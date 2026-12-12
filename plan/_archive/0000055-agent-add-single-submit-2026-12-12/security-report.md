---
title: "Security Report - 0000055-agent-add-single-submit"
summary: "Security review of the Share panel single submit fix."
---
# Security Report - 0000055-agent-add-single-submit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Fixed: a double click issued an agent token whose secret nobody saw. That token stayed valid until revoked. | `src/canvas-web/src/SharePanel.tsx:78` | Medium | Mitigated. One issue request runs at a time. |
| A client that skips this page can still issue two tokens. The server caps a canvas at 20 tokens. | The guard sits in the client only, at `src/canvas-web/src/SharePanel.tsx:78` | Low | Not mitigated. The owner can revoke tokens in the list. |

## Areas checked

- Injection points: none new.
- Credential handling: improved. Every issued secret now reaches the owner's screen.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: open by design. A network error ends the fetch, and closing the panel unmounts the agents section.
