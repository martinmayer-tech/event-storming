---
title: "Discovery - 0000070-blank-agent-name"
summary: "Raw findings before the self-check for the blank agent name fix."
---
# Discovery - 0000070-blank-agent-name

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000069 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #71 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.24`. sync-server `0.18.8`.
- A scratch probe ran a real sync server on the memory store. `POST /agent-tokens` answered 201 for each of these names:
  - three spaces
  - U+200B alone
  - U+200B, a space, and U+2060
  - U+3000 alone
- `NAME_PATTERN` (`agentTokens.ts:91`) is `^\P{Cc}{1,64}$`. It refuses control characters only.
- Presence and chat show the token name as stored. History trims a blank name and falls back to "Agent" and the id (`history.ts:252`).
- The Share panel trims the name before it posts (`SharePanel.tsx:96`). `trim()` keeps U+200B, U+2060, and other format characters.
- The panel shows "The server refused the agent name or permission." for `invalid-body` (`SharePanel.tsx:26`).
- Tests: `sync-server/test/agent-tokens.test.ts:170` lists refused names. `agent-api.test.ts:291` checks `invalid-body` bodies.
- Constraining ADRs: ADR-0019 (agent tokens), ADR-0023 (agent names), ADR-0079 (name length).
- Backlog: empty.
- Repo instructions: none.
