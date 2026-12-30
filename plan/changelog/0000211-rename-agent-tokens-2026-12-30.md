# Changelog (0000211-rename-agent-tokens, 30 Dec 2026)

**Feature:** Rename agent tokens, and keep a long agent name inside its sticky
**Version:** 0.59.0
**PR:** [#254](https://github.com/martinmayer-tech/event-storming/pull/254). The north-star skill sets the link in its post-merge commit.

## What changed

- The Share panel and the **Agent tokens** page offer **Rename** on each active or expired token. The form keeps the rules of a new name, and the secret stays the same.
- `PATCH /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` and `PATCH /api/v1/team/agent-tokens/{tokenId}` rename a token for the roles that may revoke it.
- Presence and the people map of each board take the new name at once. Stickies, the report, board images, and the PDF show it. The agent's sync connections reconnect under it.
- Earlier chat messages, history entries, and snapshots keep the old name, as ADR-0215 records.
- The author line on a sticky clips by a per-glyph width table that the page and the image renderer share. It keeps the `Agent: ` prefix and ends in an ellipsis, on every kind, turned hotspot diamonds included.
- A clipped line on the selected sticky shows the whole line in a tooltip. The Stickies list shows the whole author line for screen readers.
- The top bar's agent chip also ends a long name in an ellipsis.

## Why

The human asked: "Allow tokens to be renamed. Abbreviate if too long on stickies."

## Deviations

- No MCP tool renames a token, because the MCP server manages no tokens.

## Validation results

- agent-mcp 322 of 322, board-model 576 of 576, and canvas-web 969 of 970, with the one failure passing alone. eslint and tsc pass. The Share panel rename spec passed in Playwright.

## Skipped phases

None
