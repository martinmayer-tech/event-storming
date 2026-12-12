---
title: "Domain Glossary - Chat store pruning"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.18.2"
---
# Domain Glossary - Chat store pruning

**Feature:** 0000040-chat-store-pruning
**Version:** 0.18.2

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Chat sweep | The pass over every canvas that prunes old messages and drops empty canvases, at most once a minute | sweep | sync-server |
| Sequence floor | The highest `lastSeq` of any dropped canvas. A new canvas entry starts there. | floor | sync-server |
| Sender | One actor on one canvas, as the send limit counts it | none | sync-server |
