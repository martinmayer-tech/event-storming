---
title: "Risk: Board Model"
summary: "Risks that the board model carries."
status: "active"
version: "0.1.0"
---
# Risk - Board Model

**Component:** board-model
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| BM-R1 | A client that writes the Yjs document without `addSticky` skips the text and coordinate checks. The server does not check document content. | medium | medium | Every client in the repo writes through `addSticky`. Server-side checks belong to a later feature. |
| BM-R2 | A schema change breaks stored canvases once persistence exists | low | high | ADR-0003 asks for a migration path in roadmap row 4 |
| BM-R3 | Two stickies with equal `createdAt` from different clients | high | low | `listStickies` breaks ties by id, so every client shows one order |
