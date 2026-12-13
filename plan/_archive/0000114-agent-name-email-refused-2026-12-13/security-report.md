---
title: "Security Report - 0000114-agent-name-email-refused"
summary: "Security review of the agent name email rule."
---
# Security Report - 0000114-agent-name-email-refused

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| An agent token name could show an email address to every member | `src/sync-server/src/agentTokens.ts`, `src/sync-server/src/api.ts` | Medium | Mitigated. Issue refuses a name that holds `@`, and the caller resolver hides a stored one. |

## Areas checked

- Injection points: none. The check reads the name as a string and never builds a query from it.
- Credential handling: none touched. Secrets and hashes stay as they were.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: presence, chat, and history show "Agent " plus the token id prefix for a stored name that holds `@`. The owner's token list keeps the stored name for owners only.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The probe saw issue refuse the name with 400.
- R-002: accepted. A stored name that holds `@` shows the fallback name.
