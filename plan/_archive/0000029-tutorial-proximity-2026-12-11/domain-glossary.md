---
title: "Domain Glossary - Proximity chat and voice tutorial"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.20.0"
---
# Domain Glossary - Proximity chat and voice tutorial

**Feature:** 0000029-tutorial-proximity
**Version:** 0.20.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Proximity | Nearness on the canvas: two view centres within 1,000 canvas units (ADR-0035, ADR-0036) | nearby | board-model, canvas-web, sync-server |
| View centre | The canvas point at the middle of a person's screen | centre | canvas-web |
| Voice manager | The canvas-web object that joins, mutes, and leaves voice, and holds its state | voice | canvas-web |
| Tutorial event | A name the page records when the learner acts outside the canvas, such as `chat-sent` (ADR-0040) | panel event | canvas-web |
