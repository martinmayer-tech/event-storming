---
title: "Risk: Sync Server"
summary: "Risks that the sync server carries."
status: "active"
version: "0.4.0"
---
# Risk - Sync Server

**Component:** sync-server
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-003 | No sign-in, so anyone who reaches the server can edit any canvas | high | medium | Local runs only. Roadmap row 5 adds OIDC and access control. |
| R-004 | Large or malformed messages exhaust server memory | low | medium | 1 MiB message cap and canvas id checks |
| SS-R1 | A crash, not a graceful stop, loses up to 2 s of edits on the server | low | low | Clients keep their state and resend it on reconnect. A graceful stop stores every canvas (ADR-0011). |
| SS-R2 | The server accepts any document content. A client that skips `board-model` can write any shape. | medium | medium | Server-side content checks belong to a later feature |
| SS-R3 | The two hook workarounds in `quirks.md` depend on Hocuspocus internals | low | medium | The lockfile pins Hocuspocus. Integration tests cover both paths. |
| SS-R4 | PostgreSQL adds a start-up dependency and a new failure point in CI and in Compose | medium | low | Health checks in Compose and CI. The server exits with `storage-unavailable` instead of running without storage. |
| SS-R5 | Each store writes the full Yjs state, so a large canvas writes more bytes than an update log | low | medium | Tests cover 2,000 stickies. Incremental updates would remove the cost if a canvas outgrows 1 MB. |
