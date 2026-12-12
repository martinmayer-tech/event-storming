---
title: "Domain Glossary - Offline diff sync"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.26"
---
# Domain Glossary - Offline diff sync

**Feature:** 0000071-offline-diff-sync
**Version:** 0.24.26

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Offline diff | The Yjs updates a provider holds that the server lacks, sent as one SyncStep2 on reconnect | none | sync-server |
| Socket cap | The largest inbound WebSocket message the server reads, `maxPayload` | none | sync-server |
