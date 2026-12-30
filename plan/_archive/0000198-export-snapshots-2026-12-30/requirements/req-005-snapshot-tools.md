# REQ-005: MCP tools give agents the same snapshots

## Acceptance criteria

- AC-1: `save_snapshot`, `list_snapshots`, `get_snapshot`, `compare_snapshots`, and `delete_snapshot` call the routes.
- AC-2: `get_board_image` and `get_board_report` take a `snapshot_id`, and then draw or report that snapshot.
- AC-3: each tool that returns sticky text marks it as untrusted data.
