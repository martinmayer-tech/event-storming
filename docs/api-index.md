# API Index

> This doc lists each endpoint that a component exposes. Its manifest in `docs/manifest/` fixes its scope.

## Endpoints

| Method | Path | Component | Description | Auth |
|--------|------|-----------|-------------|------|
| GET | `/health` | `sync-server` | Answers 200 `{"status":"ok"}` | none |
| WebSocket | `/` | `sync-server` | Hocuspocus sync. The document name is the canvas id, `^[a-z0-9-]{1,64}$`. A viewer connects read-only. An expired token gets `invalid-token`. A refused update closes the document with `invalid-update`. Each connection also gets stateless `presence` and `history` pushes (ADR-0023). | OIDC token and membership, or agent token |
| GET | `/api/v1/canvases/{canvasId}/members` | `sync-server` | Lists members, pending invites, and the caller's role | OIDC token, any member |
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | `sync-server` | Invites an email, or changes a member's role | OIDC token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/invites/{email}` | `sync-server` | Withdraws an invite | OIDC token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/members/{subject}` | `sync-server` | Removes a member | OIDC token, owner |
| GET | `/api/v1/canvases/{canvasId}/agent-tokens` | `sync-server` | Lists active agent tokens | OIDC token, owner |
| POST | `/api/v1/canvases/{canvasId}/agent-tokens` | `sync-server` | Issues an agent token | OIDC token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` | `sync-server` | Revokes an agent token | OIDC token, owner |
| GET | `/api/v1/canvases/{canvasId}/stickies` | `sync-server` | Lists stickies | any token, any role |
| POST | `/api/v1/canvases/{canvasId}/stickies` | `sync-server` | Adds a sticky | any token, editor |
| GET | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | `sync-server` | Reads one sticky | any token, any role |
| PATCH | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | `sync-server` | Edits, moves, or re-kinds a sticky | any token, editor |
| DELETE | `/api/v1/canvases/{canvasId}/stickies/{stickyId}` | `sync-server` | Deletes a sticky | any token, editor |
| GET | `/api/v1/canvases/{canvasId}/export` | `sync-server` | Exports the canvas file | any token, any role |
| POST | `/api/v1/canvases/{canvasId}/import` | `sync-server` | Merges a canvas file | any token, editor |
| WebSocket | `/api/v1/canvases/{canvasId}/events` | `sync-server` | JSON event stream of sticky changes | any token, any role |
| GET | `/api/v1/canvases/{canvasId}/presence` | `sync-server` | Lists who is on the canvas | any token, any role |
| GET | `/api/v1/canvases/{canvasId}/history` | `sync-server` | Reads a page of change history | any token, any role |

The browser runs JSON export and import itself (ADR-0012). The sync server serves the WebSocket and the REST API on port 1234. Docker Compose binds that port to `127.0.0.1` only. Messages over 1 MiB close the WebSocket.

Every route apart from `/health` needs a token. The server refuses a web origin outside `ALLOWED_ORIGINS` (ADR-0015). "Any token" means an OIDC access token (ADR-0013) or an agent token (ADR-0019). [`agent-api.md`](agent-api.md) explains the agent routes and errors. `agent-mcp` exposes no endpoint. Its tools call these routes. [`agent-mcp.md`](agent-mcp.md) lists the tools.

## Versioning Strategy

The REST API carries the `/api/v1` prefix. A breaking change moves to `/api/v2`. The WebSocket follows the Hocuspocus protocol of the pinned `@hocuspocus/server` package.

## Full Specifications

| Component | OpenAPI Spec |
|-----------|-------------|
| `sync-server` | [`src/sync-server/docs/openapi.yaml`](../src/sync-server/docs/openapi.yaml) covers every HTTP route and the event stream upgrade. The Yjs WebSocket has no OpenAPI form. |
