# REQ-008: direct and group chat and voice

## Acceptance criteria

- AC-1: a person messages one other person with access, and the board owner makes a named group of people with access. Only members read a conversation, and others get 404.
- AC-2: the sync server stores the messages, so a member who was offline reads them later with an unread count. A page merges pushed and read messages by `seq` with no duplicate.
- AC-3: the Chat panel shows Nearby, People, and Groups, and the Share panel lets the owner make, edit, and delete groups. axe-core finds no serious or critical issue.
- AC-4: a member talks in a conversation's side space. The Voice panel switches on purpose, leaves the old voice first, and says when a join fails, with no fall back to nearby voice.
- AC-5: a person who leaves a group or loses the board leaves the side space at once, and gets no more tickets.
- AC-6: agent tokens read and post where they are members, through REST and six MCP tools, and get no voice and no group rights.
- AC-7: ADR-0216, `docs/agent-api.md`, `docs/agent-mcp.md`, and `openapi.yaml` describe the routes, the tools, and the retention.
