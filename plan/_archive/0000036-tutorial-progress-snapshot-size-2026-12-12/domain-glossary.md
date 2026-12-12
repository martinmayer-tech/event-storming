---
title: "Domain Glossary - Progress on large canvases"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.23.2"
---
# Domain Glossary - Progress on large canvases

**Feature:** 0000036-tutorial-progress-snapshot-size
**Version:** 0.23.2

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Trimmed record | A server progress record with no start stickies and `start.trimmed` true (ADR-0050) | trimmed start | canvas-web |
| Start snapshot | The stickies and phase of the canvas when a step began (ADR-0038) | start | canvas-web |
| Fresh start | A start snapshot the panel takes when it opens on a trimmed start | none | canvas-web |
