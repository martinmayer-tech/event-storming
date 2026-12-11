---
title: "Domain Glossary - Collaboration tutorial"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.19.0"
---
# Domain Glossary - Collaboration tutorial

**Feature:** 0000028-tutorial-collaboration
**Version:** 0.19.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Tutorial activity | The input a check reads beside the snapshots: the person count and the events since the step began | signals | canvas-web |
| Tutorial event | A name the page records when the learner acts outside the canvas, such as `invite-sent` | panel event | canvas-web |
| Person count | The presence actors of kind `human` in the last presence push | people | canvas-web |
| Presence list | The people and agents on a canvas, from the server push (ADR-0023) | who is here | canvas-web, sync-server |
| Invite | An owner's grant of a role to an email address before that person signs in | pending invite | canvas-web, sync-server |
