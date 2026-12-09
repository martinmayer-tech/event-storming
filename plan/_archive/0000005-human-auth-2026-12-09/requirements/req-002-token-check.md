---
title: "Requirement: REQ-002 - Token check"
summary: "The sync server accepts a connection only with a valid access token and closes it when the token expires."
status: "active"
version: "0.5.0"
---
# Requirement: REQ-002 - Token check

**Feature:** 0000005-human-auth
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I sign in through the identity provider and sign out again, so that only known people reach a canvas.

## Functional Requirements
- Component: sync-server, with sign-in helpers for Node clients in e2e.
- The sync server checks the token in the Hocuspocus `onAuthenticate` hook with jose 6.3.1.
- jose checks the signature against the key set at `OIDC_JWKS_URL`. The default URL is `${OIDC_ISSUER}/protocol/openid-connect/certs`.
- jose checks the issuer against `OIDC_ISSUER` and the audience against `OIDC_AUDIENCE`. The default audience is `sync-server`. jose also checks the expiry.
- The server refuses a missing, malformed, forged, wrong-audience, or expired token. It logs `{"event":"rejected","reason":"invalid-token"}`.
- The server closes a connection when its token expires. The provider then reconnects with a fresh token from oidc-client-ts.
- `main.ts` logs `auth-config-missing` and exits 1 when `OIDC_ISSUER` holds no value.
- Test: Vitest unit and integration tests sign tokens with a local key pair and serve its public key as a local key set. They never call Keycloak.
- Node clients in the e2e and perf suites fetch tokens through the test-only `e2e-cli` client with the password grant.

## Acceptance Criteria
- [ ] AC-1: A valid token opens the canvas
  - Given a sync server that trusts a local key set
  - When a client connects with a token signed by that key, with the right issuer and audience
  - Then the client receives the canvas document
- [ ] AC-2: The server refuses a bad token
  - Given a sync server that trusts a local key set
  - When clients connect with no token, a malformed token, a token from another key, a wrong audience, and an expired token
  - Then the server refuses each connection
  - And the log shows one `{"event":"rejected","reason":"invalid-token"}` line per attempt
- [ ] AC-3: Token expiry closes the connection
  - Given a client connected with a token that expires in 2 s
  - When the token expires
  - Then the server closes the connection
  - And the provider reconnects with a fresh token and receives the document again

## Dependencies
- 0000001-realtime-sync: the Hocuspocus server in `src/sync-server/src/index.ts`
- REQ-001 supplies the token in the browser
- REQ-003 runs the membership check after this token check

## Input Validation

- [ ] Input source: the Hocuspocus `token` field, and the `OIDC_ISSUER`, `OIDC_AUDIENCE`, and `OIDC_JWKS_URL` environment variables
- [ ] Allowed character pattern: a compact JWS with three base64url parts, `[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+`
- [ ] maximum length: the server refuses a token longer than 8,192 characters before any parse
- [ ] Failure behaviour: refuse the connection with reason `invalid-token`. Exit 1 with `auth-config-missing` for a missing issuer.
- [ ] Logging policy: the log shows the event, the reason, and the canvas id. It never shows the token.
