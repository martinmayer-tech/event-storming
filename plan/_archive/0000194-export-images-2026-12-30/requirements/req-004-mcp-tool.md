# REQ-004: get_board_image MCP tool

## Acceptance criteria

- AC-1: `get_board_image` returns the board picture as MCP image content, PNG, with a text line of its size and area.
- AC-2: the tool takes the area, include, and largest side options. The largest side defaults to a size that fits a model's context.
- AC-3: an API error returns a tool error with the status and code.
