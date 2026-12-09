---
title: "ADR 0015: Sharing API and origin allowlist"
summary: "The sync server serves a REST sharing API under /api/v1 from the Hocuspocus onRequest hook on its own port. ALLOWED_ORIGINS guards both the WebSocket upgrade and the API."
status: "accepted"
component: "sync-server"
version: "0.5.0"
---
# ADR-0015 - Sharing API and origin allowlist

**Feature:** 0000005-human-auth
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-09T05:55:00Z

## Context

An owner needs a way to share a canvas and remove a member. The sync server owns the membership tables from ADR-0014. Today it answers HTTP only for `GET /health`, through the Hocuspocus `onRequest` hook.

A browser sends cookies and opens WebSockets to any host. A foreign page could reach the sync server through a visitor's browser. Backlog entry 0000012 asks for a WebSocket origin allowlist, and this row pulls it in.

## Decision

- The sync server serves a REST API under `/api/v1` from its `onRequest` hook. It runs on the same port as the WebSocket sync.
- The API follows `src/sync-server/docs/openapi.yaml`. It lists members, puts an invite, deletes an invite, and deletes a member.
- Each API call needs a bearer access token. The server checks it with the code from ADR-0013.
- Any member lists members and pending invites. Only the owner changes them.
- A put for the email of a current member changes that member's role. Otherwise it creates or updates the invite.
- The server reads JSON bodies only and stops reading after 4096 bytes. A larger body returns 400.
- Errors return a JSON body `{ "error": "..." }` with codes 400, 401, 403, 404, or 409.
- `ALLOWED_ORIGINS` holds a comma-separated list of exact origins. Compose and the test suites set it to the Vite origins.
- The server checks the `Origin` header on each WebSocket connection in `onConnect`, before the token check. A foreign origin gets a refusal with the reason `origin`.
- If `ALLOWED_ORIGINS` is unset or empty, `main.ts` exits 1 with the log event `origin-config-missing`. The server never starts open to every origin.
- The API answers CORS preflight requests for allowed origins only. It returns 403 to any other origin.
- A request with no `Origin` header passes the origin check. Node clients and tests send none, and they still need a token.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Fastify or Express beside Hocuspocus | Routing, body limits, and CORS plugins | A new framework and a second HTTP stack in one process | Four routes do not need a framework |
| A second port for the API | Clean split from the sync traffic | One more port in Compose, CI, and CORS | The same port keeps one origin for the browser |
| Share through Yjs awareness or a custom message | No HTTP at all | Mixes access control into the document channel | Owners must change access without the document open |
| Refuse requests with no `Origin` header | Stricter | Blocks Node clients and the performance suite | The token check still guards those requests |
| Origin check in `onUpgrade` | Refuses before the WebSocket opens | Hocuspocus 4.10 runs `onUpgrade` for every upgrade, with no document name for logs | Either hook works. `onConnect` keeps one refusal path with the other checks. |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Adds the `/api/v1` routes, the body cap, CORS, and the origin check |
| canvas-web | Calls the API from the Share panel with the access token |
| e2e | Sets `ALLOWED_ORIGINS` and tests a foreign origin |

## Consequences

**Positive:**
- No new server, framework, or port.
- A foreign page cannot open a canvas through a visitor's browser.
- Backlog entry 0000012 closes.

**Negative:**
- The `onRequest` hook needs hand-written routing, body reading, and CORS headers.
- Each new deployment origin needs an `ALLOWED_ORIGINS` update.

**Risks:**
- A routing mistake exposes an API path without a token check. Integration tests cover every path without a token.
- A tool that omits the `Origin` header bypasses the origin check. The token check still applies.

## Related ADRs

- ADR-0013 - depends-on
- ADR-0014 - depends-on
