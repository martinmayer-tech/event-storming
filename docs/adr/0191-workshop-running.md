---
title: "ADR 0191: Workshop running"
summary: "A facilitator runs a Big Picture workshop on the board: a step strip, a shared timer, follow-me, a hotspot hold, dot voting, walk-through ticks, author colours, and interest pins. Four new Yjs roots hold the state, and the sync server checks who may change each one."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0191 - Workshop running

**Feature:** 0000175-arrow-voting, with 0000177, 0000179, and 0000180 in the same run
**Decided by:** the agent, from the nineteenth goal (ADR-0187)
**Date:** 2026-12-28T04:53:42Z

## Context

The nineteenth goal asks for a Big Picture workshop that follows the book "Introducing EventStorming" (ADR-0187). The board now holds the notation and the structure (ADR-0188, ADR-0190). A facilitator still needs the tools to run the session itself:

- A shared sense of which step the group is on, and how long it has left.
- A way to show everyone the part of the board the narrator talks about.
- A way to keep problems back until the group reaches the problems step.
- A dot vote on hotspots and opportunities, with the result hidden until the reveal.
- A record of which events the walk-through checked and which hotspots the group resolved.
- A way to see who wrote each sticky and who cares about it.

The board draws only what changes and what shows (ADR-0186). The new marks must keep that rule.

## Decision

### Shared state

- Four new Yjs roots hold the workshop. Each is a `Y.Map`.
  - `workshop` holds the step, the timer end and length, the hotspot hold, the narrator, the vote state, and the votes each.
  - `votes` maps a subject to a ballot, a list of up to 10 sticky ids. An id may repeat, as two votes on one item.
  - `pins` maps a subject to a list of up to 100 pinned sticky ids.
  - `people` maps a subject to the verified display name. Only the server writes it.
- A sticky gains `author`, a subject, and the ticks `validated` and `resolved`. Each tick follows the `pivotal` rule of ADR-0190: the model stores only `true`, and `false` deletes the key.
- The canvas file keeps the ticks and leaves the author out. A subject means nothing on another canvas.

### Server rules

- The update check reads the writer from the verified connection context. It refuses a change to `workshop` from anyone but an owner.
- A person may change only the ballot and the pins under their own subject. An owner may also clear any ballot.
- No client may change `people`. The server writes each verified name there when a writable connection connects.
- A REST write has no writer, so the check refuses any REST change to a workshop root.
- The server sends each connection a stateless `self` message with its subject, name, and role.
- The server relays a stateless `follow-view` only from the owner whom `workshop` names as narrator. Each connection may send 40 in 4 s, and the page sends at most one per 150 ms.
- `GET /api/v1/canvases/{canvasId}/workshop` returns the step, the hold, the timer, whether follow-me runs, the vote, and the progress. It lists ranked `results` only after the reveal.
- A REST create records the caller as the sticky's `author`. An agent's sticky names its token.

### Facilitator controls

- A strip in the top bar shows everyone the nine Big Picture steps as dots. It also shows the step name, the timer, and the follow line. For an owner each dot is a 24 px button that sets the step.
- A **Workshop** dock button opens a panel with four sections: **Facilitation**, **Vote**, **Progress**, and **People**.
- **Facilitation** lets an owner pick a step, start a timer, add a minute, and stop it. When the timer runs out, the page announces it.
- **Follow me** names the owner as narrator. Every other page follows the narrator's view until its person presses **Stop following** or the owner stops.
- **Hold hotspots until the problems step** takes the hotspot kind out of every palette but the owner's until the problems step.

### Arrow voting

- An owner starts a vote with 1 to 10 votes each, two by default. Starting or ending a vote clears every ballot.
- During a vote an owner or editor casts and takes back votes on hotspots and opportunities in **Pain points**. A viewer sees no vote control.
- Before the reveal each person sees only their own votes. After it the panel ranks the items by votes, and the board shows a count on each.

### Walk-through progress

- A domain event's edit menu has a **Validated** toggle, and a hotspot's has **Resolved**. The board draws a tick for each.
- **Pain points** shows the open hotspot count and a resolve button per hotspot. **Progress** counts validated events and open hotspots.

### Authors and pins

- A sticky a person adds records them as its author. The board draws a strip in the author's colour along its left edge.
- Each colour comes from a hash of the subject over ten dark tones, so the board stores no colour.
- **Pin my interest** in any sticky's edit menu pins it for the person. The board draws up to three pins as small avatars, then a count.
- **People** lists each person with their colour and pin count. **Show author colours** hides the strips on that page only.

### Drawing

- The board draws the author strip, the tick, the vote count, and the pins only for stickies on screen.
- Each sticky keeps a badge key. A move or a text edit leaves the key alone, so the scene skips the redraw.
- The page reads each workshop root again only after a change to that root.

### Agents

- The agent MCP server gains `get_workshop`, so it lists 28 tools. Its description marks the vote result text as untrusted.
- `add_sticky` and `update_sticky` take `validated` and `resolved`.

## Consequences

- A facilitator can run a Big Picture session on the board, from the first step to the ranked vote.
- Ballots travel in the shared document. The app hides them until the reveal, but a member who reads the raw document can see them. The votes stay hidden, not secret.
- The hotspot hold and the vote window guide the page only. A server rule that raced a facilitator click would refuse a well-behaved client in a loop.
- Agents read the workshop and tick events, but no agent changes the facilitator state.

## Alternatives considered

- **Secret ballots on the server.** The server would need a store and a route outside the document. The goal asks for hidden votes in the app, and the shared root keeps votes live and offline-safe.
- **Store each person's colour.** A hash gives the same colour on every page with nothing to sync or keep valid.
- **Enforce the hold and the vote window on the server.** A late update from a client that saw the old step would fail and close its connection.
- **Follow-me through awareness state.** Awareness reaches every client with no check of the sender. A relay lets only the narrator owner steer other views.
