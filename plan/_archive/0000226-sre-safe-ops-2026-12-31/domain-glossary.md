---
title: "Domain Glossary - Safe server operations"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.1.0"
---
# Domain Glossary - Safe server operations

**Feature:** 0000226-sre-safe-ops
**Version:** e2e 0.56.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Rollback | The move back to the commit that ran before an update, after a failed check | undo | deploy/server/update.sh |
| Rebuild | Bringing the app back on a new server from the settings file and a backup | recovery | deploy/server/rebuild.sh |
| Recovery time target | The time from the decision to rebuild until people edit again | RTO | ADR-0227 |
| Data-loss limit | The board changes a fault may lose, counted in time | RPO | ADR-0228 |
