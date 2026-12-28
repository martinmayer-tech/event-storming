# Changelog (0000191-mcp-feedback-fixes, 28 Dec 2026)

**Feature:** MCP feedback fixes
**Version:** 0.45.0
**PR:** [#217](https://github.com/martinmayer-tech/event-storming/pull/217)

## What changed

- One agent batch holds stickies, lanes, frames, and connectors. Connectors name their ends by a key in the batch or a sticky id (ADR-0197).
- The batch layout gives each lane a row and each event a column. People and systems sit above their event, and other kinds below.
- Agent batches land as finished work. A short notice names the agent and fades, and the History panel lists each batch with Show and Undo.
- Undo removes every sticky, lane, frame, and connector of a batch in one step.
- Each sticky shows its author's name in small text. The People switch reads **Show author names**, and the colour strips are gone.
- A pivotal event draws a thin dotted black line from its bottom edge. A fixed Pivotal events lane under the top bar names each phase, and editors rename it in place.
- **Tidy up** in the Structure panel and the `arrange_board` tool lay out the whole board. A second tidy writes nothing.
- The MCP server adds `add_pivotal_event`, `set_pivotal_label`, and `arrange_board`. The summary lists connector ends, each hotspot's event, and the phase labels.
- A board token on a team-only route gets 403 `team-token-required`, and the MCP error names the team token.
- Agent tokens end after one of eleven choices from 6 hours to 12 months, 7 days by default. The forms warn about long choices.
- The Share panel shows the board id with a copy button, and a second button copies the board name.

## Why

The human ran bundle 5 with a Claude Code session and listed the gaps it found. The review bar, the red author strips, and the red pivotal lines also needed fixes.

## Deviations

- The run filed the four bundle 5 drafts as backlog entries 0000187 to 0000190. The records PR deletes them, as the backlog rule asks for pulled-in entries.
- `add_pivotal_event` after an event does not shift later events. Its description tells the agent to call `arrange_board`.
- Connectors get no routing. Aligned columns keep the arrows clear.

## Validation results

- board-model passed 408, agent-mcp 267, canvas-web 853, e2e vitest 173, and sync-server 570 with 115 PostgreSQL and Keycloak cases skipped locally.

## Skipped phases

None
