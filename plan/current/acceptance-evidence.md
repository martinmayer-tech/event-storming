# Acceptance evidence - 0000024 proximity text chat

## Checks

| Check | Result |
|-------|--------|
| Lint, typecheck, and build | pass |
| Full suite with PostgreSQL, clean clone | 888 passed, 0 failed, 1 skipped |
| New tests | 29: 4 in `board-model`, 9 in `sync-server`, 6 in `canvas-web`, 10 in `agent-mcp`, and 1 Playwright spec |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0 in P3. P2 logged 2 `Rework:` lines for REQ-002.

## Security

Overall risk: low. No critical, high, or medium finding.

- S-001 (low, accepted): the chat push reaches every browser on the canvas, and the panel hides far messages. ADR-0035 records that proximity filters the view only.
- S-002 (low, accepted): `src/sync-server/src/chat.ts` keeps empty canvas entries and rate entries until a restart.
- S-003 to S-006 (mitigated): React renders text nodes, and the MCP tools carry the untrusted-data note. `readChatBody` takes exactly 3 keys, and no log line holds chat text.

## Execution

| Criterion | Outcome |
|-----------|---------|
| REQ-001 AC-1, AC-3 | verified. A fresh canvas read empty. A NUL text got 400, and the 11th post in 10 s got 429. |
| REQ-001 AC-2 | verified for order and the near filter. The 200-message and 24-hour caps are not-verifiable in a run, and `chat-store.test.ts` covers them. |
| REQ-002 AC-1 to AC-3 | verified in Chromium. The note showed. A near agent message showed with the "Agent" label, and a far one never showed. Enter sent from the view centre, and a 429 kept the text. |
| REQ-003 AC-1 to AC-3 | verified against the running server. A viewer may post. A revoked token got 401, a non-member 403, and an unknown canvas 404. No log line held chat text. |
| REQ-004 AC-1 to AC-3 | verified through the `event-storming-mcp` bin. It listed 14 tools, and `send_chat` and `read_chat` made a round trip. Bad input failed with no request. |

Not verifiable: the 200-message and 24-hour caps of REQ-001 AC-2. Missing programs: none.

## Docs edit pass

- Changed docs: `README.md`, ADR-0035, `docs/agent-api.md`, `docs/agent-mcp.md`, and 5 system docs.
- Edits: 4, in 3 docs. Cycles: 1. Final `prose-check.mjs` exit code: 0.
