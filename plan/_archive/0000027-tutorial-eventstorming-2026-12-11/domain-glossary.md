---
title: "Domain Glossary - EventStorming session tutorial"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.18.0"
---
# Domain Glossary - EventStorming session tutorial

**Feature:** 0000027-tutorial-eventstorming
**Version:** 0.18.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Tutorial section | The session phase a step belongs to: Big Picture, Process Modelling, Software Design, Technology, or Wrap-up | part | canvas-web |
| Step id | The stable name of a tutorial step, such as `commands`. Saved progress stores it. | step key | canvas-web |
| Note flag | A boolean in the snapshot, true when the sticky holds a technology note | has note | canvas-web |
| Enforce the timeline | The Big Picture activity that orders domain events from left to right (eventstorming.com) | arrange | canvas-web |
| Hotspot | A sticky that marks a problem, a question, or a pain point (ADR-0024) | pain point | board-model, canvas-web |
| Reverse narrative | A Big Picture check that walks the timeline from the end back to the start | backwards walkthrough | canvas-web |
