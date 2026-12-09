# API Index

> This doc lists each endpoint that a component exposes. Its manifest in `docs/manifest/` fixes its scope.

## Endpoints

| Method | Path | Component | Description | Auth |
|--------|------|-----------|-------------|------|
| GET | `/health` | `sync-server` | Answers 200 with `{"status":"ok"}` while the server runs | none |
| WebSocket | `/` | `sync-server` | Hocuspocus sync. The document name is the canvas id and must match `^[a-z0-9-]{1,64}$`. A viewer connects read-only. An expired token gets `invalid-token` at once. | bearer token and membership |
| GET | `/api/v1/canvases/{canvasId}/members` | `sync-server` | Lists members, pending invites, and the caller's role | bearer token, any member |
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | `sync-server` | Invites an email as editor or viewer, or changes a member's role | bearer token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/invites/{email}` | `sync-server` | Withdraws an invite | bearer token, owner |
| DELETE | `/api/v1/canvases/{canvasId}/members/{subject}` | `sync-server` | Removes a member and closes their connections | bearer token, owner |

JSON export and import run in the browser and use no endpoint (ADR-0012). The sync server serves the WebSocket and the REST API on port 1234. Docker Compose binds that port to `127.0.0.1` only. Messages over 1 MiB close the WebSocket.

Every route apart from `/health` needs an access token from the identity provider (ADR-0013). The server refuses a web origin outside `ALLOWED_ORIGINS` (ADR-0015).

## Versioning Strategy

The REST API carries the `/api/v1` prefix. A breaking change moves to the next prefix, such as `/api/v2`. The WebSocket follows the Hocuspocus protocol of the pinned `@hocuspocus/server` package.

## Full Specifications

| Component | OpenAPI Spec |
|-----------|-------------|
| `sync-server` | [`src/sync-server/docs/openapi.yaml`](../src/sync-server/docs/openapi.yaml) covers `GET /health` and the sharing API. The WebSocket has no OpenAPI form. |
