---
title: "Risk: Sync Server"
summary: "Risks that the sync server carries."
status: "active"
version: "0.7.0"
---
# Risk - Sync Server

**Component:** sync-server
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-004 | Large or malformed messages exhaust server memory | low | medium | A 16 MiB Yjs message cap (ADR-0087), a 1 MiB event stream cap, and canvas id checks |
| SS-R1 | A crash, not a graceful stop, loses up to 2 s of edits on the server | low | low | Clients keep their state and resend it on reconnect. A graceful stop stores every canvas (ADR-0011). |
| SS-R2 | Closed. The server checks every update against the canvas schema (ADR-0020). | none | none | The update check on a shadow document |
| SS-R3 | The hook workarounds Q-1, Q-2, Q-7, Q-8, Q-17, and Q-23 in `quirks.md` depend on Hocuspocus internals | low | medium | The lockfile pins Hocuspocus. Integration tests cover each path. |
| SS-R4 | PostgreSQL adds a start-up dependency and a new failure point in CI and in Compose | medium | low | Health checks in Compose and CI. The server exits with `storage-unavailable` instead of running without storage. |
| SS-R5 | Each store writes the full Yjs state, so a large canvas writes more bytes than an update log | low | medium | Tests cover 2,000 stickies. Incremental updates would remove the cost if a canvas outgrows 1 MB. |
| SS-R6 | The test realm holds fixed passwords in the repository. Someone could deploy it as a production realm. | low | high | The README marks the realm as test-only. Compose binds Keycloak to the loopback address, and the production override removes it (ADR-0152). |
| SS-R7 | A canvas has exactly one owner, and no route moves ownership. An owner who leaves strands the canvas. | medium | medium | The README lists the limit. A later feature can add a transfer. |
| SS-R8 | When the key set at `OIDC_JWKS_URL` stays out of reach, the server refuses every connection and API call with `invalid-token` | low | high | `jose` caches the key set after the first fetch. Compose starts the sync server after Keycloak. |
| SS-R9 | The server drops a viewer's updates and does not tell the client. A client that skips the `readonly` scope sees its own edits vanish on reload. | low | low | `canvas-web` hides every edit control for a viewer. |
| SS-R10 | A session revoked at Keycloak keeps its open connections until the token expires | medium | low | The server closes each connection at the token `exp`, and Keycloak issues short-lived access tokens. |
| SS-R11 | The access tables hold email addresses, which count as personal data | high | medium | The server stores only verified emails in lower case. No log line holds an email address. |
| SS-R12 | A server clock that runs ahead of the issuer refuses a token up to 30 s sooner than before, since `exp` has no clock tolerance | low | low | `canvas-web` renews a token with less than 30 s left before each connect, and renews again after an `invalid-token` refusal (ADR-0016) |
| SS-R13 | A local copy in a browser replays an edit that the server refuses on every reconnect | low | medium | The server checks each replayed update. `canvas-web` treats `invalid-update` as final, stops the provider, and asks for a reload. |
| SS-R14 | A forged client fills the log, because Hocuspocus writes a `console.error` for every refused update (Q-19) | medium | low | The server writes one `update-refused` line per refusal. A refused connection syncs no more. |
| SS-R15 | The shadow document doubles memory per loaded canvas | high | low | A canvas of 2,000 stickies adds about 500 KB. The shadow goes when the canvas unloads. |
| SS-R16 | A leaked agent token works until the owner revokes it or it expires, up to 365 days | low | medium | 90-day default expiry. Revocation closes every connection within 1 s. The token binds to one canvas and one role. |
| SS-R17 | An outside client still sends its event stream token in the URL, so it gets 401 and the token reaches proxy logs | low | medium | The stream ignores the URL (ADR-0157). The agent guide shows both header forms, and the owner can revoke a token that reached a log. |
| SS-R18 | The `beforeSync` check and the `onUpgrade` hand-off depend on Hocuspocus internals (Q-17, Q-23) | low | medium | The lockfile pins Hocuspocus. Integration tests send forged updates and open the stream through the real server. |
| SS-R19 | A slow event stream reader holds memory in the server send buffer | low | low | Each stream sends small JSON messages. A later feature can drop slow readers. |
| SS-R20 | Many adds and deletes leave small Yjs records that no cap counts (ADR-0151) | low | low | REST writes have a rate limit. The sticky cap bounds the live content. |
| SS-R21 | Each server process counts calls and live messages on its own, so two processes double the limit | low | low | One process serves the product today. |
| SS-R22 | The message pace depends on the Hocuspocus hook order and on `pause()` of the `ws` socket (ADR-0161) | low | medium | The lockfile pins both. A test floods a real server and fails when the socket does not pause. |
