---
title: "Domain Glossary - Tutorial progress on the sync server"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.23.0"
---
# Domain Glossary - Tutorial progress on the sync server

**Feature:** 0000032-tutorial-progress-sync
**Version:** 0.23.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Tutorial progress | The stored record of one person's tutorial on one canvas: step id, start snapshot, step actions, and heard state (ADR-0038, ADR-0044) | progress | canvas-web, sync-server |
| Server progress | The tutorial progress record that the sync server keeps per subject and canvas (ADR-0045) | server record | canvas-web, sync-server |
| Browser copy | The tutorial progress record in localStorage, which the page reads at once | local progress | canvas-web |
| Progress pull | The page start step that writes the server record to the browser copy (ADR-0045) | pull | canvas-web |
