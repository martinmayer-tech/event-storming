---
title: "Domain Glossary - Tutorial actions survive a reload"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.22.0"
---
# Domain Glossary - Tutorial actions survive a reload

**Feature:** 0000031-tutorial-reload-events
**Version:** 0.22.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Tutorial progress | The stored record of one person's tutorial on one canvas: step id, start snapshot, step actions, and heard state (ADR-0038, ADR-0044) | progress | canvas-web |
| Step actions | The distinct tutorial event names since the current step began (ADR-0044) | stored events | canvas-web |
| Tutorial event | A name the page records when the learner acts outside the canvas, such as `history-opened` (ADR-0040) | panel event | canvas-web |
