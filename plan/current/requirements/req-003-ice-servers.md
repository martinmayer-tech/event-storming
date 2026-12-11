---
title: "Requirement: REQ-003 - ICE servers"
summary: "A person-only route returns STUN and TURN servers with a 1-hour TURN credential, and Compose runs coturn."
status: "active"
version: "0.16.0"
---
# Requirement: REQ-003 - ICE servers

**Feature:** 0000025-proximity-voice
**Source:** US-003
**Priority:** must-have

## User Story

As a collaborator behind a strict network, my browser reaches peers through a TURN relay with a short-lived credential.

## Functional Requirements
- Component: sync-server, in the `/api/v1` canvas routes and `docs/openapi.yaml`, plus `docker-compose.yml`.
- `GET /api/v1/canvases/{canvasId}/voice/ice-servers` returns 200 `{"iceServers": [...], "ttl": 3600}`.
  - A person with canvas access may call it. An agent token gets 403 `forbidden`.
  - The other errors match `GET /stickies`: 401, 403, and 404.
- The server reads 2 optional variables at start-up.
  - `TURN_URLS` holds a comma-separated list. Each entry starts with `stun:`, `turn:`, or `turns:`. A bad entry stops the start-up with a clear message.
  - `TURN_SECRET` holds the coturn shared secret, at least 16 characters.
- Without `TURN_URLS`, `iceServers` is empty. A browser on the same network still links through host candidates.
- With `TURN_URLS` and no `TURN_SECRET`, the route returns the URLs with no credential.
- With both, the route returns the URLs with `username` and `credential`.
  - `username` is `{expiry}:{subject}`, where `expiry` is the Unix time in seconds 3,600 s ahead.
  - `credential` is the base64 HMAC-SHA1 of the username with the secret, as coturn `use-auth-secret` checks.
- Compose adds a `coturn` service from `coturn/coturn` on port 3478 over UDP and TCP, with relay ports 49160 to 49200 over UDP.
  - It runs `--use-auth-secret` with `${TURN_SECRET:-eventstorming-turn-secret}`, as Compose defaults the PostgreSQL password.
  - The sync server service gets `TURN_URLS` for `localhost:3478` and the same `TURN_SECRET`.
- No response or log line holds the secret.

## Acceptance Criteria
- [ ] AC-1: No TURN settings
  - Given a server with no `TURN_URLS`
  - When a person calls the route
  - Then the response is 200 with `{"iceServers": [], "ttl": 3600}`
- [ ] AC-2: TURN credential
  - Given a server with `TURN_URLS` and `TURN_SECRET`, and a fixed clock
  - When a person calls the route
  - Then the response lists the URLs with a username of the expiry and the subject
  - And the credential matches an HMAC-SHA1 that the test makes
- [ ] AC-3: Access and settings checks
  - Given an agent token, no token, a non-member, an unknown canvas, and a bad `TURN_URLS` entry
  - When each calls the route, or the server starts
  - Then the agent gets 403 `forbidden`, the others get 401, 403, and 404, and the start-up fails with a message that names `TURN_URLS`
  - And the Compose file holds the `coturn` service with `use-auth-secret`, and no response or log holds the secret

## Dependencies
- 0000007-agent-api: the `/api/v1` access checks and error codes
- ADR-0036: voice design

## Input Validation

- [ ] Input source: the canvas id in the path, and the `TURN_URLS` and `TURN_SECRET` variables
- [ ] Allowed character pattern: each URL starts with `stun:`, `turn:`, or `turns:`
- [ ] maximum length: 10 URLs, each at most 256 characters
- [ ] Failure behaviour: a bad variable stops the start-up. A bad call gets the usual error code.
- [ ] Logging policy: never log the secret or a credential
