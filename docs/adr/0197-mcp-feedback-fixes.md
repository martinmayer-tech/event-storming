---
title: "ADR 0197: Agent batches land as finished work on a tidy board"
summary: "One agent batch holds stickies, lanes, frames, and connectors, lays them out by lane, and lands with no review step. Pivotal events get a dotted line and a phase label lane, stickies show author names, and tokens end after a chosen time."
status: "partly superseded"
component: "board-model"
version: "0.1.0"
---
# ADR-0197 - Agent batches land as finished work on a tidy board

**Decided by:** the human reviewed a board that a Claude Code session built through the MCP tools on 2026-12-28. The human set the main choices. They cover review, author names, pivotal lines and their lane, the MCP pivotal tools, and token expiry. The agent chose the design.
**Date:** 2026-12-28
**Status note:** ADR-0205 removes the spark badge, so an agent's name starts at the normal inset and reads "Agent: " first. The rest of this decision stands.
**Status note:** ADR-0200 supersedes the spacing of the batch layout and of Tidy up. Batches pack the wall, and Tidy up keeps a tight grid. The rest of this decision stands.

## Context

The live test found five MCP gaps:

- The layout ignored lanes.
- Undo left lanes behind.
- Connectors went one at a time.
- The summary left out links.
- A board token got an unclear 403.

The human also called the review bar a burden and the layout poor. Red author strips clashed with red pivotal lines. ADR-0194 and ADR-0195 described the bar and the strips.

## Decision

- One batch body takes `stickies`, `lanes`, `frames`, and `connectors`. A sticky, lane, or frame may carry a client `key`. A connector names each end by a key of the batch or a sticky id. A frame takes `around`, a list of sticky keys it grows to fit.
- A sticky names its lane by a lane key of the batch or the name of a lane on the board. Each lane is a row. Events take one column each in time order across every lane.
- Actors and external systems stack above their event, and every other linked kind below. A pivotal event gets an empty column after it, and its own stickies below go into that column, so its line runs clear.
- Every object a batch writes keeps `batch` and `author` for good. Nothing keeps a batch. The History panel lists each batch, and Undo deletes all its objects in one transaction. One Ctrl+Z brings them back.
- A short notice names the agent and what it added, and fades after 5 seconds with no click. The spark badge stays.
- The phase label lives on the sticky as `pivotalLabel`, 1 to 80 code points. A label marks the event pivotal. Clearing the flag clears the label in the same write.
- A pivotal line is a thin dotted line in the text ink. It starts at the bottom edge of its sticky and runs down the board. The fixed Pivotal events lane under the top bar names each phase above its line, and editors rename it in place.
- `arrange_board` and **Tidy up** share one plan function. It follows the batch rules, attaches a sticky to the event it shares a connector with, or else to the nearest event in its lane. A second tidy writes nothing. Connectors get no routing, as aligned columns keep arrows clear.
- A board token on a team-only route gets 403 `team-token-required`, and the MCP error names the team token and the Agent tokens page.
- Each sticky shows its author's name in small text, clipped to fit. The name hides below the label scale with no redraw. A REST write by an agent records the token name in the people root, so every page can name its stickies.
- Tokens take `expiresIn` as one of eleven choices from `6h` to `12mo`, `expiresInHours` from 6 to 8760, or the old `expiresInDays`. The default is 7 days. A month counts as 730 hours. The forms warn about 60 days and more.

## Alternatives

- A separate batches root would hold the batch list in one place. Marks on each object need no new root, and undo reads them directly.
- Keeping the review bar with an auto-keep timer would still interrupt people. The human ruled it out.
- Routing connectors around stickies would need a path search on every move. Aligned columns gave clear arrows for the shapes a workshop draws.
- Calendar months for token expiry would make the limit depend on the start date. Fixed hours keep the cap at 8760.

## Consequences

- An agent builds a whole flow with lanes, arrows, and phases in one call, and a person undoes it from the History panel.
- Batch marks stay on objects, so the History panel list grows with every batch.
- `add_pivotal_event` after an event does not shift later events. The agent calls `arrange_board` to tidy the result.
