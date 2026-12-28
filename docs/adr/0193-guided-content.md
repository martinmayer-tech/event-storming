---
title: "ADR 0193: Guided content"
summary: "The tutorial follows the book's Big Picture flow, a new board can start from a template, and a glossary kind, a rephrase flag, and a wrap-up checklist join the board. WebKit runs as two CI shards."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0193 - Guided content

**Decided by:** the human approved the nineteenth goal on 2026-12-27 and the bundles on 2026-12-28. The agent chose the design.
**Date:** 2026-12-28

## Context

The nineteenth goal follows the book Introducing EventStorming. Its remote chapter warns that a blank board ends as scattered clusters. It advises seeding a few pivotal events and empty frames first. The old tutorial started on a blank board. It never reached problems, the vote, or the wrap-up. The book also places definitions below the flow. It flags a sticky to reword, and it closes a session with a visual checklist.

## Decision

- Board templates live in `board-model` as plain data. `applyTemplate` writes one template in one transaction. It refuses a full board before it writes.
- Three templates exist: **Blank board**, **Big Picture**, and **Big Picture remote**. Each Big Picture template seeds four pivotal milestone events, lanes, and a **Definitions** frame below the flow.
- **Big Picture remote** adds a braindump frame and one frame per section between milestones. It also adds a lane for people and systems, and a label with the remote recipe.
- The home page keeps **New canvas** for a blank board. A **Start from a template** list links to `/new?template=<id>`.
- The canvas page applies the template once, only when the person may edit and the board holds no sticky, lane, or frame. The new canvas address drops the query.
- The tutorial's Big Picture section now runs from seeded milestones through these steps:
  1. the hotspot hold and chaotic exploration
  2. the timeline, pivotal events, and lanes
  3. people and systems, and the walk-through
  4. problems and opportunities, and the vote
  5. the wrap-up checks
- The tutorial snapshot reads lanes, the pivotal and validated flags, and the workshop state. A saved step id that the new flow removed maps to its nearest new step.
- A `glossary` kind joins `STICKY_KINDS` after `label`, so every stored kind keeps its place. Every phase palette offers it, as a definition may arrive at any time.
- A `rephrase` flag joins the true-or-absent sticky flags. Each sticky's edit menu has a **Rephrase** toggle, and the board draws a small flag. The sticky never turns, so it never reads as a hotspot.
- The wrap-up check counts events against 100 to 200, hotspots, and external systems. The owner ticks that someone asked "what is missing?". The tick lives in the workshop root as `askedMissing`, so everyone sees one answer.
- The wrap-up check is a section of the **Workshop** panel, so the dock gains no button.
- The side column reads the dock's height, so a dock that wraps to two rows stays clear of an open panel.
- CI runs the WebKit end-to-end tests as two shards. The **End-to-end tests** summary check stays.
- `product.yml` holds the version that `product-version.mjs` derives, and a repo test keeps it equal to `docs/about.md`.

## Consequences

- A new group starts with a skeleton and fills the gaps between milestones, as the remote chapter advises.
- A template applies on the first page that can edit. A second person who opens the new board first, as an editor, would apply it instead. Only the owner knows the new address at that moment, so this stays rare.
- The REST API and the MCP tools take the glossary kind and the rephrase flag. Templates have no route yet. A later MCP row may add one.
- The tutorial cannot check the vote or the hold for a person who is not the owner. That person skips those steps.
- WebKit takes about as long as the other browsers in CI, at the cost of one more runner.
