---
title: "Discovery - 0000114-agent-name-email-refused"
summary: "Raw findings before the self-check for agent token names that hold an email."
---
# Discovery - 0000114-agent-name-email-refused

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000113 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #115 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.68`. sync-server `0.18.25`.
- `src/sync-server/src/agentTokens.ts:116` `checkInput` accepts any visible name of 1 to 64 characters, `@` included.
- `src/sync-server/src/api.ts:91` gives the stored token name to the agent caller. Presence, chat, and history show it.
- `src/sync-server/src/presence.ts:57` turns a person username that holds `@` into "Person " plus the subject prefix. Agent names get no such check.
- ADR-0023 states that the server never shows an email address. `openapi.yaml:1338` and `docs/agent-api.md:233` repeat it.
- A probe (hunt pass 15, `agent-email-name.mts`) issued a token named `alice@example.com`. Presence and chat both showed that name.
- Backlog: empty.
- Repo instructions: none.
