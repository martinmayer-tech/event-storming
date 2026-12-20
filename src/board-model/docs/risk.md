---
title: "Risk: Board Model"
summary: "Risks that the board model carries."
status: "active"
version: "0.7.0"
---
# Risk - Board Model

**Component:** board-model
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| BM-R1 | A client that writes the Yjs document without `addSticky` skips the client checks | low | medium | `sync-server` runs `checkChangedStickies` on every update and refuses a bad one (ADR-0020) |
| BM-R5 | A rule added to the schema check refuses edits to stickies that old data breaks | low | medium | The check reads only changed keys. An edit to such a sticky must fix it. An ADR covers each rule change. |
| BM-R2 | A schema change breaks stored canvases and saved files | low | high | PostgreSQL storage and the file `version` field give a migration path (ADR-0011, ADR-0012) |
| BM-R3 | Two stickies with equal `createdAt` from different clients | medium | low | `listStickies` breaks ties by id, so every client shows one order. One process never makes a tie (ADR-0160). |
| BM-R4 | An imported file reuses a sticky id from another canvas, so import skips that sticky | medium | low | Import merges by id within the target canvas only. The status line reports the skipped count. |
