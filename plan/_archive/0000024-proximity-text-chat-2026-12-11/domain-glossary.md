---
title: "Domain Glossary - Proximity text chat"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.15.0"
---
# Domain Glossary - Proximity text chat

**Feature:** 0000024-proximity-text-chat
**Version:** 0.15.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Chat message | A short text from an actor with a canvas point, a time, and a sequence number per canvas. sync-server keeps it in memory. | message | board-model, sync-server, canvas-web, agent-mcp |
| Chat point | The canvas point a message comes from: the sender's view centre for a person, or a chosen point for an agent | origin, position | board-model, sync-server, canvas-web, agent-mcp |
| View centre | The canvas point at the centre of a person's canvas area | viewport centre | canvas-web |
| Near | Within 1,000 canvas units of a point (`CHAT_RADIUS`) | in range, nearby | board-model, sync-server, canvas-web, agent-mcp |
| Chat cursor | The highest sequence number a reader has seen. A read returns the messages above it. | after, seq | sync-server, agent-mcp |
| Canvas unit | One pixel of the canvas at zoom 1, the unit of sticky positions | world unit | board-model, canvas-web |
