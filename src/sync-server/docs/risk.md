---
title: "Risk: Sync Server"
summary: "Risks that the sync server carries."
status: "active"
version: "0.6.0"
---
# Risk - Sync Server

**Component:** sync-server
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-004 | Large or malformed messages exhaust server memory | low | medium | 1 MiB message cap and canvas id checks |
| SS-R1 | A crash, not a graceful stop, loses up to 2 s of edits on the server | low | low | Clients keep their state and resend it on reconnect. A graceful stop stores every canvas (ADR-0011). |
| SS-R2 | The server accepts any document content from an owner or an editor. A client that skips `board-model` can write any shape. | medium | medium | Server-side content checks belong to a later feature |
| SS-R3 | The hook workarounds Q-1, Q-2, Q-7, and Q-8 in `quirks.md` depend on Hocuspocus internals | low | medium | The lockfile pins Hocuspocus. Integration tests cover each path. |
| SS-R4 | PostgreSQL adds a start-up dependency and a new failure point in CI and in Compose | medium | low | Health checks in Compose and CI. The server exits with `storage-unavailable` instead of running without storage. |
| SS-R5 | Each store writes the full Yjs state, so a large canvas writes more bytes than an update log | low | medium | Tests cover 2,000 stickies. Incremental updates would remove the cost if a canvas outgrows 1 MB. |
| SS-R6 | The test realm holds fixed passwords in the repository. Someone could deploy it as a production realm. | low | high | The README marks the realm as test-only. Compose binds Keycloak to the loopback address. |
| SS-R7 | A canvas has exactly one owner, and no route moves ownership. An owner who leaves strands the canvas. | medium | medium | The README lists the limit. A later feature can add a transfer. |
| SS-R8 | When the key set at `OIDC_JWKS_URL` stays out of reach, the server refuses every connection and API call with `invalid-token` | low | high | `jose` caches the key set after the first fetch. Compose starts the sync server after Keycloak. |
| SS-R9 | The server drops a viewer's updates and does not tell the client. A client that skips the `readonly` scope sees its own edits vanish on reload. | low | low | `canvas-web` hides every edit control for a viewer. |
| SS-R10 | A session revoked at Keycloak keeps its open connections until the token expires | medium | low | The server closes each connection at the token `exp`, and Keycloak issues short-lived access tokens. |
| SS-R11 | The access tables hold email addresses, which count as personal data | high | medium | The server stores only verified emails in lower case. No log line holds an email address. |
| SS-R12 | A server clock that runs ahead of the issuer refuses a token up to 30 s sooner than before, since `exp` has no clock tolerance | low | low | `canvas-web` renews a token with less than 30 s left before each connect, and renews again after an `invalid-token` refusal (ADR-0016) |
| SS-R13 | A local copy in a browser replays edits on reconnect, and the server takes them without a content check | medium | medium | The server checks the role on each connection and drops a viewer's updates. Server-side content checks wait for backlog 0000013. |
