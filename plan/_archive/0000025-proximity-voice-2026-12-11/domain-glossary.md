---
title: "Domain Glossary - Proximity voice"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.16.0"
---
# Domain Glossary - Proximity voice

**Feature:** 0000025-proximity-voice
**Version:** 0.16.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| In voice | A person who pressed **Join voice** and has not left | joined | sync-server, canvas-web |
| Voice roster | The people in voice on one canvas, each with a peer id, a name, and a view centre. sync-server keeps it in memory. | roster | sync-server, canvas-web |
| Peer id | A random id that the server makes for one connection in voice | peerId | sync-server, canvas-web |
| Voice link | One WebRTC connection that carries audio between two browsers | peer connection | board-model, canvas-web |
| Signal | An offer, an answer, or an ICE candidate that one browser sends to one peer through the server | signalling message | sync-server, canvas-web |
| ICE servers | The STUN and TURN addresses, with a TURN credential, that a browser uses to find a path to a peer | ICE config | sync-server, canvas-web |
| Link range | Within 1,000 canvas units, the distance at which a browser links to a peer (`VOICE_LINK_RADIUS`) | near | board-model, canvas-web |
| Drop range | Past 1,200 canvas units, the distance at which a browser drops a link (`VOICE_DROP_RADIUS`) | far | board-model, canvas-web |
| View centre | The canvas point at the centre of a person's canvas area | viewport centre | canvas-web |
