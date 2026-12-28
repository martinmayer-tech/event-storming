# REQ-004: MCP board-building tools

## Acceptance criteria

- AC-1: `EVENT_STORMING_CANVAS` is optional. With no open board, board tools answer `400 no-board`.
- AC-2: `create_board`, `list_boards`, and `open_board` let a team token build and switch boards, and the change feed follows.
- AC-3: `add_stickies` adds a batch in timeline order, with the agent as author.
