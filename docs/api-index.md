# API Index

> This doc lists each endpoint that a component exposes. Its manifest in `docs/manifest/` fixes its scope.

## Endpoints

| Method | Path | Component | Description | Auth |
|--------|------|-----------|-------------|------|
| GET | `/health` | `sync-server` | Answers 200 `{"status":"ok"}` (ADR-0128) | none |
| WebSocket | `/` | `sync-server` | Syncs canvases (ADR-0103, ADR-0151), read-only for viewers. Pushes presence and history. | OIDC token and membership, or agent token |
| GET | `/api/v1/canvases/{canvasId}/members` | `sync-server` | Lists members and invites (ADR-0110) | OIDC token, any member |
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | `sync-server` | Invites and emails, or sets roles (ADR-0085, ADR-0232) | OIDC token, owner or editor, or editor agent token |
| POST | `/api/v1/canvases/{canvasId}/invites/{email}/email` | `sync-server` | Resends the invite email (ADR-0232) | as above |
| DELETE | `/api/v1/canvases/{canvasId}/invites/{email}` | `sync-server` | Withdraws invites | OIDC token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/members/{subject}` | `sync-server` | Removes members (ADR-0124) | OIDC token, owner |
| GET | `/api/v1/canvases` | `sync-server` | Lists the caller's canvases (ADR-0181) | OIDC token |
| GET | `/api/v1/canvases/{canvasId}/agent-tokens` | `sync-server` | Lists active and recently expired agent tokens with their status (ADR-0211) | OIDC token, owner |
| POST | `/api/v1/canvases/{canvasId}/agent-tokens` | `sync-server` | Issues agent tokens (ADR-0086, ADR-0130) | OIDC token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` | `sync-server` | Revokes agent tokens | OIDC token, owner |
| POST | `/api/v1/canvases/{canvasId}/agent-tokens/{tokenId}/rotate` | `sync-server` | Rotates an agent token and returns its secret once (ADR-0211) | OIDC token, owner |
| GET | `/api/v1/canvases/{canvasId}/stickies` | `sync-server` | Lists stickies | any token, any role |
| POST | `/api/v1/canvases/{canvasId}/stickies` | `sync-server` | Adds a sticky (ADR-0029, ADR-0149, ADR-0159) | any token, editor |
| GET | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | `sync-server` | Reads one sticky (ADR-0077) | any token, any role |
| PATCH | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | `sync-server` | Changes a sticky | any token, editor |
| DELETE | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | `sync-server` | Deletes a sticky | any token, editor |
| GET, POST, PATCH, DELETE | `/api/v1/canvases/{canvasId}/items/...` | `sync-server` | Reads and writes items (ADR-0240) | any token, editors write |
| PATCH | `/api/v1/canvases/{canvasId}/connectors/{connectorId}` | `sync-server` | Sets a connector's style, heads, and label (ADR-0243) | any token, editors write |
| POST | `/api/v1/canvases/{canvasId}/layout` | `sync-server` | Aligns, distributes, or tidies 2 to 500 stickies and items (ADR-0246) | any token, editors write |
| GET | `/api/v1/canvases/{canvasId}/search`, `/tags` | `sync-server` | Searches the board, and counts its tags (ADR-0249, ADR-0250) | any token |
| POST, GET | `.../files`, `.../files/{fileId}` | `sync-server` | Board files (ADR-0252) | editor, any |
| POST | `.../links`, `.../items/lines` | `sync-server` | Link cards, lines (ADR-0253, ADR-0255) | editor |
| GET | `/api/v1/canvases/{canvasId}/export` | `sync-server` | Exports the canvas | any token, any role |
| POST | `/api/v1/canvases/{canvasId}/import` | `sync-server` | Merges a canvas file | any token, editor |
| GET | `/api/v1/canvases/{canvasId}/phase` | `sync-server` | Reads the phase (ADR-0024) | any token, any role |
| PUT | `/api/v1/canvases/{canvasId}/phase` | `sync-server` | Sets phase | any token, editor |
| GET | `/api/v1/canvases/{canvasId}/name` | `sync-server` | Reads the canvas name (ADR-0181) | any token, any role |
| PUT | `/api/v1/canvases/{canvasId}/name` | `sync-server` | Renames the canvas (ADR-0181) | any token, editor |
| GET | `/api/v1/canvases/{canvasId}/workshop` | `sync-server` | Reads the workshop, with vote results after the reveal (ADR-0191) | any token, any role |
| WebSocket | `/api/v1/canvases/{canvasId}/events` | `sync-server` | Streams sticky changes (ADR-0102, ADR-0145, ADR-0157) | any token, any role |
| GET | `/api/v1/canvases/{canvasId}/presence` | `sync-server` | Lists presence (ADR-0114, ADR-0134) | any token, any role |
| GET | `/api/v1/canvases/{canvasId}/history` | `sync-server` | Reads history pages (ADR-0028, ADR-0105) | any token, any role |
| GET, POST, DELETE | `/api/v1/canvases/{canvasId}/snapshots/...` | `sync-server` | Saves, reads, and compares board snapshots (ADR-0210) | any token. Editors save. |
| POST | `/api/v1/canvases/{canvasId}/chat` | `sync-server` | Sends chat through the proximity service (ADR-0035, ADR-0098, ADR-0213) | agent token, any role |
| GET | `/api/v1/canvases/{canvasId}/chat` | `sync-server` | Reads chat from the proximity service (ADR-0054, ADR-0132, ADR-0213) | any token, any role |
| POST | `/api/v1/canvases/{canvasId}/proximity/ticket` | `sync-server` | Gets a one-time proximity ticket for voice (ADR-0213) | OIDC token, any role |
| GET, POST, PUT, PATCH | `/api/v1/team/...` | `sync-server` | Team roles, people, accounts, and set-up (ADR-0169, ADR-0182, ADR-0231, ADR-0233) | OIDC token |
| GET, PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | `sync-server` | Own tutorial progress, 20 writes/10 s (ADR-0049, ADR-0109) | OIDC token, any role |

Browsers handle JSON files (ADR-0012). The server listens on `0.0.0.0:1234` (ADR-0116, ADR-0121). Yjs messages over 16 MiB close sockets.

Only `/health` needs no token. The server refuses origins outside `ALLOWED_ORIGINS` (ADR-0015). "Any token" means OIDC (ADR-0013) or agent (ADR-0019). [`agent-api.md`](agent-api.md) and [`agent-mcp.md`](agent-mcp.md) explain agent use.

## Versioning Strategy

REST routes start with `/api/v1`. A breaking change moves to `/api/v2`. The WebSocket follows the pinned Hocuspocus protocol.

## Full Specifications

| Component | OpenAPI Spec |
|-----------|-------------|
| `sync-server` | [`src/sync-server/docs/openapi.yaml`](../src/sync-server/docs/openapi.yaml) covers every HTTP route and the event stream. |
