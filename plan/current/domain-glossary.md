---
title: "Domain Glossary - Tutorial engine and first steps"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.17.0"
---
# Domain Glossary - Tutorial engine and first steps

**Feature:** 0000026-tutorial-engine
**Version:** 0.17.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Tutorial step | One unit of the tutorial: a title, a body, and an optional check | lesson, step | canvas-web |
| Step check | A pure function that decides from two canvas snapshots whether a step is complete | completion rule | canvas-web |
| Canvas snapshot | The phase and each sticky id, kind, and position at one moment, with no text | snapshot | canvas-web |
| Start snapshot | The canvas snapshot taken when the learner moves to a step | baseline | canvas-web |
| Tutorial progress | The current step index and its start snapshot, kept in localStorage | progress | canvas-web |
| Chaotic exploration | The opening of a Big Picture session, where people add domain events without discussion (eventstorming.com) | brainstorm | canvas-web |
| Canvas unit | One pixel of the canvas at zoom 1, the unit of sticky positions | world unit | board-model, canvas-web |
