# REQ-004: Agents get a clear refusal on a held sticky

## Acceptance criteria

- AC-1: `PATCH` and `DELETE` on a held sticky answer 423 with `sticky-locked` and the holder's name.
- AC-2: `update_sticky` and `delete_sticky` return a tool error that names the holder and tells the agent to try again later.
- AC-3: the tool text, `docs/agent-api.md`, and `docs/agent-mcp.md` describe the lock.
