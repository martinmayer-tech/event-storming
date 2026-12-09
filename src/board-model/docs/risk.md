---
title: "Risk: Board Model"
summary: "Risks that the board model carries."
status: "active"
version: "0.4.0"
---
# Risk - Board Model

**Component:** board-model
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| BM-R1 | A client that writes the Yjs document without `addSticky` skips the text and coordinate checks. The server does not check document content. | medium | medium | Every client in the repo writes through `addSticky`. Server-side checks belong to a later feature. |
| BM-R2 | A schema change breaks stored canvases and saved files | low | high | PostgreSQL storage and the file `version` field give a migration path (ADR-0011, ADR-0012) |
| BM-R3 | Two stickies with equal `createdAt` from different clients | high | low | `listStickies` breaks ties by id, so every client shows one order |
| BM-R4 | An imported file reuses a sticky id from another canvas, so import skips that sticky | medium | low | Import merges by id within the target canvas only. The status line reports the skipped count. |
