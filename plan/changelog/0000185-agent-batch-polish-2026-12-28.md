# Changelog (0000185-agent-batch-polish, 28 Dec 2026)

**Feature:** Agent batch polish
**Version:** 0.43.0
**PR:** [#213](https://github.com/martinmayer-tech/event-storming/pull/213)

## What changed

- Each sticky an agent wrote shows a small spark in its bottom-left corner (ADR-0195).
- Each sticky of a pending agent batch shows a dashed blue outline until a person selects **Keep**.
- Only stickies on screen draw the two marks, and a move or a text edit draws nothing again.
- **Show** in the **Agent changes** bar fits the whole batch in view with padding. It never zooms past 100%.
- The Share panel lists the team tokens that work on the board, read-only. Team Owners and Admins get a link to the **Agent tokens** page.
- A new route, `GET /api/v1/canvases/{canvasId}/team-tokens`, lists those tokens for any board member.
- If a team token loses its board record during board creation, the server deletes the empty board. A revoked token gets 401.

## Why

The human named four gaps that bundle 4 left open:

- no mark for agent stickies
- a **Show** that only centred
- no team tokens in the Share panel
- an empty board after a revocation race

## Deviations

- The roadmap had no row for this work, so the run reserved id 0000185 and added the row under the nineteenth goal.

## Validation results

- canvas-web passed 789, sync-server 629 with 8 skipped against a local PostgreSQL 16, agent-mcp 201, board-model 366, and e2e vitest 173.

## Skipped phases

None
