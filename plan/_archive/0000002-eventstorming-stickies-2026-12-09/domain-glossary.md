---
title: "Domain Glossary - EventStorming stickies"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.2.0"
---
# Domain Glossary - EventStorming stickies

**Feature:** 0000002-eventstorming-stickies
**Version:** 0.2.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas | One infinite surface that holds one EventStorming map. A canvas id names it. | board, map | board-model, sync-server, canvas-web |
| Canvas id | A lowercase string of letters, digits, and hyphens, 1 to 64 long. It names the shared document. | document name | sync-server, canvas-web |
| Canvas document | The Yjs document that holds the state of one canvas | Y.Doc | board-model, sync-server |
| Sticky | One note on a canvas, with a kind, text, and a position | sticky note, element | board-model, canvas-web |
| Collaborator | A human or agent connected to a canvas | participant | sync-server, canvas-web |
| Facilitator | The collaborator who leads an EventStorming session | moderator | canvas-web |
| Sticky kind | The EventStorming notation type of a sticky. It takes one of eight ids and sets the colour, size, and label (ADR-0006). | sticky type, element type | board-model, canvas-web |
| Domain event | Something that happened in the domain that matters to experts, in the past tense. Orange. The default kind. | event | board-model, canvas-web |
| Command | An intent or decision that a user or system makes, which can cause a domain event. Blue. | action | board-model, canvas-web |
| Actor | A person or group who makes a decision or issues a command. Small yellow. | user, persona | board-model, canvas-web |
| Policy | A rule that reacts to a domain event and issues a command. "Whenever this, then that." Lilac. | reaction, process | board-model, canvas-web |
| Read model | The information an actor needs to make a decision. Green. | view, query model | board-model, canvas-web |
| External system | A system outside the domain that sends or takes events or commands. Pink. | third party | board-model, canvas-web |
| Aggregate | A cluster of domain objects that takes commands and keeps a consistency rule. Large pale yellow. | consistency boundary | board-model, canvas-web |
| Hotspot | A pain point, risk, question, or conflict on the map. Neon pink diamond. | pain point, issue | board-model, canvas-web |
| Legend | The on-page list of the eight kinds with their colour, shape, and name | key | canvas-web |
| Palette | The "Sticky kind" select that sets the kind of the next sticky | kind picker | canvas-web |
| Style table | The map in `canvas-web` from each kind to its fill, width, height, and rotation | kind styles | canvas-web |
