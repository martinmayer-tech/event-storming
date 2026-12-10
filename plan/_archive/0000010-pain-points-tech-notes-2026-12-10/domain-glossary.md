---
title: "Domain Glossary - Hotspots, phases, and tech notes"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.10.0"
---
# Domain Glossary - Hotspots, phases, and tech notes

**Feature:** 0000010-pain-points-tech-notes
**Version:** 0.10.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Phase | The EventStorming stage a canvas follows: `big-picture`, `process-modelling`, or `software-design`. It guides the palette and legend. It never refuses a kind. | canvas phase, workshop phase | board-model, sync-server, canvas-web, agent-mcp, e2e |
| Big Picture | The first phase and the default. It offers domain event, hotspot, actor, and external system. A canvas with no phase reads as Big Picture. | `big-picture` | board-model, canvas-web, agent-mcp |
| Process Modelling | The second phase. It offers the Big Picture kinds plus command, policy, and read model. | `process-modelling` | board-model, canvas-web, agent-mcp |
| Software Design | The third phase. It offers all eight sticky kinds, which adds aggregate. | `software-design` | board-model, canvas-web, agent-mcp |
| Phase kinds | The sticky kinds a phase offers in the palette and legend, in `STICKY_KINDS` order. board-model exports them as `PHASE_KINDS`. | `PHASE_KINDS` | board-model, canvas-web |
| Canvas root | A top-level shared type of the canvas Yjs document. This row allows two: `stickies` and `canvas`. The `canvas` root, a `Y.Map`, holds only `phase`. | Yjs root | board-model, sync-server |
| Sticky | One EventStorming element on a canvas, held as a `Y.Map` in the `stickies` root: `id`, `kind`, `text`, `x`, `y`, `createdAt`, and now an optional `note` | sticky note, card | board-model, sync-server, canvas-web, agent-mcp |
| Sticky kind | One of the eight EventStorming element types in `STICKY_KINDS`. A sticky with no kind reads as a domain event (ADR-0007). | kind | board-model, sync-server, canvas-web, agent-mcp |
| Hotspot | The sticky kind `hotspot`, which marks a problem, a question, or a risk on the map | `hotspot` | board-model, canvas-web, agent-mcp, e2e |
| Pain point | A problem in the modelled system that a hotspot records. This tool treats every hotspot as a pain point. | issue | canvas-web, e2e |
| Pain points panel | The canvas-web panel behind the "Pain points" button. It lists every hotspot top to bottom, then left to right, and centres the view on the one a person chooses. | pain points list | canvas-web, e2e |
| Technology note | An optional text of at most 500 characters on a sticky that records the technology behind it. It lives under the sticky key `note`. An empty string clears it. | note, tech note | board-model, sync-server, canvas-web, agent-mcp |
| Note marker | The small "T" tag in the top-right corner of a sticky that holds a technology note. The accessible list item adds "Technology note: " and the note. | marker, T tag | canvas-web, e2e |
| Canvas file | The JSON export of a canvas, format `eventstorming-canvas`. Version 2 adds the canvas `phase` and each sticky's `note`. The parser reads versions 1 and 2. | export file | board-model, sync-server, canvas-web, agent-mcp |
| Agent | A program that acts on a canvas with an agent token rather than a human sign-in | digital collaborator, bot | sync-server, canvas-web, agent-mcp, e2e |
| Agent token | A credential bound to one canvas and one role, `editor` or `viewer`, with an owner-set name of 1 to 64 characters. sync-server owns it. | API token | sync-server, agent-mcp |
| Actor | The writer of a change or a present party: kind `human` with an OIDC subject as `id`, or kind `agent` with a token id as `id` | author | sync-server, canvas-web, agent-mcp |
| History entry | One stored record of a sticky change. A note edit records as an `update` entry. A phase change records none in this row. | entry, history row | sync-server, canvas-web, agent-mcp |
| Tool error | A tool result with `isError: true` and the text `{status} {error code}`, such as `403 read-only` | error result | agent-mcp, docs |
