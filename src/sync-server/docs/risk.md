---
title: "Risk: Sync Server"
summary: "Risks that the sync server carries."
status: "active"
version: "0.1.0"
---
# Risk - Sync Server

**Component:** sync-server
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-003 | No sign-in, so anyone who reaches the server can edit any canvas | high | medium | Local runs only. Roadmap row 5 adds OIDC and access control. |
| R-004 | Large or malformed messages exhaust server memory | low | medium | 1 MiB message cap and canvas id checks |
| SS-R1 | A restart loses every canvas, because documents live in memory | high | medium | Roadmap row 4 adds persistence |
| SS-R2 | The server accepts any document content. A client that skips `board-model` can write any shape. | medium | medium | Server-side content checks belong to a later feature |
| SS-R3 | The two hook workarounds in `quirks.md` depend on Hocuspocus internals | low | medium | The lockfile pins Hocuspocus. Integration tests cover both paths. |
