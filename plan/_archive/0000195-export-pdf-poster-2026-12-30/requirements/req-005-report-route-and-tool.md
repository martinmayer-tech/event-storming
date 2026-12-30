# REQ-005: agents read the same report

Tests label it 0000196 REQ-002 and REQ-003.

## Acceptance criteria

- AC-1: `GET /api/v1/canvases/{canvasId}/report` answers the Markdown report, or the CSV with `format=csv`, to any member or token.
- AC-2: another format or a repeated key answers 400 `invalid-query`, and a stranger gets 403.
- AC-3: the MCP tool `get_board_report` returns the report as text after the untrusted-data line, cut at `max_chars` at a line end.
