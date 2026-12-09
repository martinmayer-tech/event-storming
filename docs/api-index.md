# API Index

> This doc lists each endpoint that a component exposes. Its manifest in `docs/manifest/` fixes its scope.

## Endpoints

| Method | Path | Component | Description | Auth |
|--------|------|-----------|-------------|------|
| GET | `/health` | `sync-server` | Answers 200 with `{"status":"ok"}` while the server runs | none |
| WebSocket | `/` | `sync-server` | Hocuspocus sync. The document name is the canvas id and must match `^[a-z0-9-]{1,64}$`. | none |

JSON export and import run in the browser and use no endpoint (ADR-0012). The sync server serves both on port 1234. Docker Compose binds that port to `127.0.0.1` only. Messages over 1 MiB close the WebSocket.

## Versioning Strategy

The API has no version prefix. No public API exists for outside clients. The WebSocket follows the Hocuspocus protocol of the pinned `@hocuspocus/server` package.

## Full Specifications

| Component | OpenAPI Spec |
|-----------|-------------|
| `sync-server` | [`plan/_archive/0000001-walking-skeleton-2026-12-09/openapi-spec.yaml`](../plan/_archive/0000001-walking-skeleton-2026-12-09/openapi-spec.yaml) covers `GET /health`. The WebSocket has no OpenAPI form. |
