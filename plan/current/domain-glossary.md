---
title: "Domain Glossary - Walking skeleton"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.1.0"
---
# Domain Glossary - Walking skeleton

**Feature:** 0000001-walking-skeleton
**Version:** 0.1.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas | One infinite surface that holds one EventStorming map. A canvas id names it. | board, map | board-model, sync-server, canvas-web |
| Canvas id | A lowercase string of letters, digits, and hyphens, 1 to 64 long. It names the shared document. | document name | sync-server, canvas-web |
| Canvas document | The Yjs document that holds the state of one canvas | Y.Doc | board-model, sync-server |
| Sticky | One note on a canvas, with text and a position | sticky note, element | board-model, canvas-web |
| Collaborator | A human or agent connected to a canvas | participant | sync-server, canvas-web |
| Facilitator | The collaborator who leads an EventStorming session | moderator | canvas-web |
