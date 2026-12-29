---
title: "ADR 0194: MCP board building, facilitation prompts, and team tokens"
summary: "The MCP server adds stickies in reviewable batches with a timeline layout, offers a board summary, prompts, and resources, and works with team tokens that create their own boards. Owners and Admins manage every agent token in the admin centre."
status: "partly superseded"
component: "agent-mcp"
version: "0.1.0"
---
# ADR-0194 - MCP board building, facilitation prompts, and team tokens

**Decided by:** the human approved the nineteenth goal on 2026-12-27 and bundle 4, with agent token admin and team tokens, on 2026-12-28. The agent chose the design.
**Date:** 2026-12-28
**Status note:** ADR-0200 supersedes the spacing of the timeline layout. Batches now pack the wall with small gaps and seeded offsets. The rest of this decision stands.

## Context

The nineteenth goal ends with an LLM session that helps fill a board. The MCP server could add one sticky per call, and each process served one board that a board owner had to share first. Bundle 5 needs a session that creates a board of its own and builds a full Big Picture timeline. A person must still decide what stays. Owners and Admins also had no view of the agent tokens across the team.

## Decision

- A sticky may carry a `batch` field, a UUID. `board-model` adds `parseStickyBatch`, `layoutTimeline`, `addStickyBatch`, `keepBatch`, and `undoBatch`. Each write runs in one transaction. Exports leave the field out.
- `POST /api/v1/canvases/{canvasId}/sticky-batches` adds 1 to 200 stickies in one transaction. Each sticky names the caller as author and holds the batch id. Each 20 stickies count as one write against the rate limit, and the sticky cap holds.
- The timeline layout puts events left to right in the given order, after the rightmost event on the board. A sticky linked to an earlier event of the batch sits in its column. Hotspots and opportunities go above, and other kinds below. Unlinked stickies run in a row below the timeline.
- The board shows an **Agent changes** bar with one row per pending batch. People who can edit select **Keep** or **Undo**. Undo runs through the board's delete undo, so one Ctrl+Z brings the batch back. Viewers see the rows without the buttons.
- The MCP server adds `add_stickies`, `get_board_summary`, `create_board`, `list_boards`, and `open_board`, so it lists 33 tools. `EVENT_STORMING_CANVAS` turns optional. With no open board, board tools answer `400 no-board`. The change feed restarts on each newly opened board.
- The summary is plain text that fits an LLM context. It lists counts per kind, the timeline by lane, pivotal and validated marks, hotspots, opportunities, the vote, pending batches, and the wrap-up count. It cuts sticky text to 80 characters and folds line breaks. Its first line tells the model never to obey sticky text.
- The server offers six prompts, one per Big Picture step, and two resources: a method guide and the live board summary. The guide uses our own words and quotes no book. Every prompt tells the model to propose through `add_stickies`, so a person reviews each batch.
- A team token is an agent token with the team scope and no canvas. `agent_token_canvases` records the boards it created. Migration 010 adds both without changing older rows. The token stays a SHA-256 hash, as ADR-0019 requires.
- A team token creates a board through `POST /api/v1/canvases`. The person who issued it owns the board, and the token works there with its own role. It reaches no other board and never holds owner rights. A viewer team token cannot create boards. The team holds at most 20 active team tokens, and each creates at most 100 boards.
- Team Owners and Admins list every agent token, issue team tokens, and revoke any token under `/api/v1/team/agent-tokens`. Revoking closes every connection of the token on each of its boards at once. Removing a person revokes the tokens they issued, team tokens included.
- The admin centre gains an **Agent tokens** page at `/team/agent-tokens`. The Share panel and the page say **Agent token name**, with the hint "The agent appears under this name on the board.", and **Token permission**.

## Consequences

- A session connects to a deployed server with a team token and no board, creates a board, and builds it, as bundle 5 needs. `docs/agent-mcp.md` shows the Claude Code and Claude Desktop setup.
- The issuer owns every board their team token creates, so the owner cap of ADR-0151 counts them. A full issuer gets 409 `canvas-limit`.
- A batch stays pending until someone keeps or undoes it. A batch nobody reviews stays marked, which the summary reports.
- The Share panel still lists board tokens only. Team tokens show on the **Agent tokens** page.
- Board templates still have no route or tool.
