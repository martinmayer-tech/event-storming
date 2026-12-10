---
title: "Domain Glossary - Agent REST and WebSocket API"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.7.0"
---
# Domain Glossary - Agent REST and WebSocket API

**Feature:** 0000007-agent-api
**Version:** 0.7.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Agent | A program that acts on a canvas with an agent token rather than a human sign-in | digital collaborator, bot | sync-server, canvas-web, e2e |
| Agent token | A credential bound to one canvas and one role, `editor` or `viewer`. It expires after 1 to 365 days. sync-server owns it. | API token | sync-server, canvas-web |
| Token secret | The string `esa_` plus 43 base64url characters from 32 random bytes. The server returns it once, on create. | token value | sync-server, canvas-web |
| Token hash | The SHA-256 hash of a token secret, the only form the `agent_tokens` table stores | secret hash | sync-server |
| Revocation | The owner's act that ends a token at once. It closes every open connection of the token within 1 s. | revoke | sync-server, canvas-web |
| Actor | The writer of a change: kind `human` with an OIDC subject, or kind `agent` with a token id | author | sync-server |
| Event stream | The JSON WebSocket at `/api/v1/canvases/{id}/events` that sends a snapshot and then each sticky change | change feed | sync-server |
| Shadow document | A server-side copy of a loaded canvas document. Each candidate update applies to it before the live document. | mirror document | sync-server |
| Update check | The schema check of the stickies that an update changes, run on the shadow document. A failure gives `invalid-update`. | server-side validation | board-model, sync-server, canvas-web |
| Direct connection | A Hocuspocus server-side connection to a document, which REST writes use. It skips `onAuthenticate` and `beforeSync`. | openDirectConnection | sync-server |
| Convergence | The state in which every copy of a canvas gives the same `listStickies` output after all updates arrive | eventual consistency | board-model, sync-server |
| Outage | A span of time in which a client has no working link to the sync server, while the page stays open | offline period, cut | canvas-web, sync-server, e2e |
| Link state | What the page shows about its link to the sync server: connected, reconnecting, or offline | connection status | canvas-web |
| Unsynced change | One local Yjs transaction since the server last acknowledged a sync | pending change | canvas-web |
| Local copy | The canvas document a browser keeps in IndexedDB database `es-canvas:{subject}:{canvasId}` through y-indexeddb | offline copy, local store | canvas-web |
| Last known role | The role the server last granted the subject on the canvas, stored with the local copy | cached role | canvas-web |
| Token renewal | canvas-web fetches a fresh access token through oidc silent renewal when the current one has less than 30 s left | silent renew | canvas-web |
