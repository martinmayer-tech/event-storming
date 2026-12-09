---
title: "ADR 0013: OpenID Connect sign-in and token check"
summary: "Keycloak 26.4 serves as the test identity provider. canvas-web signs in with oidc-client-ts through the code flow with PKCE, and the sync server checks each access token locally with jose."
status: "proposed"
component: "sync-server"
version: "0.5.0"
---
# ADR-0013 - OpenID Connect sign-in and token check

**Feature:** 0000005-human-auth
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-09T05:55:00Z

## Context

Any client reads and writes any canvas today. The north star fixes OpenID Connect for humans and Keycloak in Docker Compose for tests. Tests never call a real identity provider.

The browser reaches Keycloak at `localhost:8080`. The sync server inside Compose reaches it at `keycloak:8080`. A token names one issuer, so both paths need the same issuer string.

Node test clients and the performance suite run without a browser. They still need real tokens.

A P0 spike ran Keycloak 26.4 from Docker Hub with an imported test realm. The import took 24 s. A password grant returned a token with audience `sync-server`. `quay.io` sits outside the network allowlist.

## Decision

- Compose runs `keycloak/keycloak:26.4` from Docker Hub in dev mode. It imports `deploy/keycloak/eventstorming-realm.json` at start-up.
- `KC_HOSTNAME` sets the issuer to `http://localhost:8080/realms/eventstorming` for every caller.
- The realm holds the public client `canvas-web`. It allows the authorisation code flow with PKCE `S256` only.
- The realm holds the test-only public client `e2e-cli`. It allows the password grant for Node test clients and the performance suite.
- An audience mapper on both clients adds `sync-server` to the `aud` claim of each access token.
- The realm holds test users with fixed passwords and verified email addresses. The README marks the realm as test-only.
- canvas-web uses `oidc-client-ts` 3.5.0. It stores the user in session storage and renews the token silently before expiry.
- canvas-web passes the access token as the Hocuspocus provider `token`. The provider sends a fresh token on each reconnect.
- The sync server uses `jose` 6.3.1 with `createRemoteJWKSet` and `jwtVerify`. It checks the signature, issuer, audience, and expiry, with 30 s clock tolerance.
- The server reads `OIDC_ISSUER` and `OIDC_AUDIENCE`. It reads the key set from `OIDC_JWKS_URL`, or from the issuer's `/protocol/openid-connect/certs` path when that variable stays unset.
- Inside Compose, `OIDC_JWKS_URL` points at `http://keycloak:8080`. The issuer check still expects `http://localhost:8080`.
- `onAuthenticate` runs the check. A refusal logs a JSON line with the reason `invalid-token`. The line never holds the token.
- The server sets a timer at the token `exp` and closes the connection when it fires. The provider then reconnects with a renewed token.
- `main.ts` exits at start-up with an `auth-config-missing` log line when `OIDC_ISSUER` stays unset. `OIDC_AUDIENCE` defaults to `sync-server`.
- Unit tests sign tokens with a local key pair from `jose` and serve its public key through an injected key set. They need no Keycloak.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keycloak JS adapter in canvas-web | Maintained by the Keycloak team | Ties the client to one provider | The north star keeps the provider replaceable |
| Hand-written code flow with PKCE | No dependency | Renewal, state, and nonce checks carry security risk | A maintained library covers these edge cases |
| `jsonwebtoken` with `jwks-rsa` on the server | Wide use | Two packages, CommonJS only, and no Web Crypto | `jose` covers both jobs in one ESM package with no dependencies |
| Token introspection at Keycloak per connection | Sees a revoked session at once | One network call per connection, and Keycloak becomes a hard runtime dependency | Breaks the sync gate target. Local checks need only the cached key set. |
| Session cookie through a backend-for-frontend | Keeps tokens out of browser scripts | Adds a server, and the WebSocket needs cookie and CSRF handling | Row 0000007 needs bearer tokens for agents anyway |
| `quay.io/keycloak/keycloak` image | The upstream registry | Blocked by the network allowlist | The Docker Hub image carries the same release |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Adds `onAuthenticate`, the token check, the expiry timer, and the OIDC settings |
| canvas-web | Adds sign-in, sign-out, silent renewal, and the provider token |
| e2e | Signs in through the browser in Playwright and through `e2e-cli` in Node clients |
| CI | Starts Keycloak first in each job that needs it and waits on its health endpoint |

## Consequences

**Positive:**
- No canvas read or write happens without a valid token.
- The token check needs no network call after the first key set fetch.
- Unit tests run with no identity provider.

**Negative:**
- Keycloak adds 20 to 40 s to each CI job that needs it.
- A session revoked at Keycloak keeps its open connections until the token expires.
- The realm file holds test passwords in the repository.

**Risks:**
- Someone deploys the test realm as a production realm. The README warning and loopback-only ports reduce this risk.
- The Docker Hub image drifts from the upstream release. A digest pin fixes that.

## Related ADRs

- ADR-0004 - related-to
- ADR-0010 - related-to
- ADR-0014 - related-to
- ADR-0015 - related-to
