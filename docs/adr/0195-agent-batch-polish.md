---
title: "ADR 0195: Agent batch polish"
summary: "Agent stickies carry a spark and pending batches a dashed outline. Show fits a whole batch, the Share panel lists the team tokens of a board, and a failed token record no longer leaves an empty board."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0195 - Agent batch polish

**Decided by:** the human named four gaps that ADR-0194 left open on 2026-12-28. The agent chose the design.
**Date:** 2026-12-28
**Status note:** ADR-0205 supersedes the agent spark. An agent's sticky now reads "Agent: " and the token name, with no spark. The rest of this decision stands.

## Context

ADR-0194 let an LLM session add stickies as reviewable batches with a team token. Four gaps remained.

- A sticky an agent wrote looked like any other on the board. A pending batch showed only in the **Agent changes** bar.
- **Show** centred the view on a batch at the current zoom, so a wide batch could stay partly off screen.
- The Share panel listed board tokens only, so a member could not see which team token worked on the board.
- Board creation claimed the board, then recorded it for the token. A revocation between the two steps left the issuer an empty board.

## Decision

- An agent sticky, whose author starts with `agent:`, draws a small spark in its bottom-left corner. The other corners already hold the vote, the rephrase flag, the walk-through tick, and the pins.
- A sticky of a pending batch draws a dashed blue outline 4 pixels outside its box until a person selects **Keep**.
- Both marks join the badge key of ADR-0191. Only stickies on screen draw them, and a move or a text edit draws nothing again. The scene builds each shape once and shares it, as with the vote badge.
- **Show** fits the whole batch with 48 canvas pixels of padding in the area the chrome leaves clear. The fit stops at 100%, so a batch of one sticky shows at its normal size. The scene gains an optional `fitTo` control.
- `GET /api/v1/canvases/{canvasId}/team-tokens` lists the active team tokens that work on a board. Any member may read it, as with the member list. It never holds a secret. An agent token gets 403 `human-only`.
- The Share panel lists those tokens with their permission and end date and no buttons. Team Owners and Admins also get a link to the **Agent tokens** page. A board with no team token shows no section.
- If the token record fails after the claim, the server deletes the claimed board with the new `releaseClaim` store call. The call deletes a board only while its owner is its sole member, with no invite and no saved document. A token revoked meanwhile gets 401 `invalid-token`. A token filled meanwhile gets 409 `board-limit`.

## Alternatives

- One transaction for the claim and the record would need the access store and the token store to share a client. The two stores stay apart, and the memory stores have no transactions. Deleting the empty claim closes the gap with less change.
- A Revoke button in the Share panel would duplicate the **Agent tokens** page. Only team Owners and Admins manage team tokens, so the panel links there instead.

## Consequences

- People see at a glance which stickies an agent wrote and which still wait for review.
- The perf gate of ADR-0186 holds, as the marks add no work for stickies off screen or for unchanged stickies.
- A team token's board appears in the issuer's list only once the token record succeeds.
