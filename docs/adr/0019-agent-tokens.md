---
title: "ADR 0019: Agent tokens"
summary: "The sync server issues opaque esa_ agent tokens from 32 random bytes and stores only their SHA-256 hash. Each token binds to one canvas and one role. Only the owner, signed in through OIDC, issues, lists, and revokes them."
status: "accepted"
component: "sync-server"
version: "0.7.0"
---
# ADR-0019 - Agent tokens

**Feature:** 0000007-agent-api
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-10T02:40:00Z

## Context

Only a person with a browser sign-in can reach a canvas today. The sync server accepts only Keycloak access tokens (ADR-0013). An agent has no way to sign in, and no identity of its own.

The owner must control what each agent may do. The design binds each token to one canvas and one role, editor or viewer. Revocation must close open connections within 1 s. Tokens and revocations must survive a server restart.

The P0 spike measured the token checks:

| Check | Time per call |
|-------|---------------|
| SHA-256 hash lookup with `timingSafeEqual` | 1.5 to 2.0 µs |
| RS256 JWT signature check | 100 to 127 µs |

The spike showed that `onAuthenticate` can tell an `esa_` token from a JWT by its prefix. An unknown token and a token for another canvas both got `invalid-token`. Revocation through the access-version pattern from ADR-0014 closed the connection with code 4401. The reconnect got `invalid-token` about 1 s later.

## Decision

- An agent token reads `esa_` plus 43 base64url characters. The server draws 32 bytes from `crypto.randomBytes` and encodes them without padding.
- The server stores only the SHA-256 hash of the whole token, in the `agent_tokens` table (migration M-005). It shows the secret once, in the issue response.
- The server finds a token by its hash. It compares the stored hash with `timingSafeEqual`.
- Each token binds to one canvas and one role, `editor` or `viewer`. A token never holds the `owner` role.
- A token name holds 1 to 64 printable Unicode characters, with no control characters.
- The issue body keeps the 4,096-byte cap from ADR-0015. A bad body returns 400 `invalid-body`.
- A token expires 90 days after issue by default. The owner may pick 1 to 365 days. The server refuses a longer expiry with `invalid-body`.
- A canvas holds at most 20 active tokens. An active token has no revocation time and has not expired. Expired and revoked tokens do not count. A 21st issue returns 409 `token-limit`.
- The routes sit under `/api/v1/canvases/{canvasId}/agent-tokens`. They list, issue, and revoke tokens, as `src/sync-server/docs/openapi.yaml` states.
- Only the owner calls these routes, and only with an OIDC access token. An agent token on these routes returns 403 `human-only`. A non-owner gets 403 `not-owner`.
- Revocation sets `revoked_at`. It then bumps the access version for the subject `agent:{tokenId}` and closes that subject's open connections. The REST, sync, and event stream paths all check the token on each request or connection.
- An agent token works on the REST API, the Yjs sync endpoint, and the event stream. The actor for an agent reads `{ "kind": "agent", "id": tokenId }`.
- The list response holds active tokens only. Each entry holds the id, name, role, creator subject, and times. It never holds the secret or the hash.
- An expired, revoked, unknown, or foreign-canvas token gets 401 `invalid-token`.
- The server logs `agent-token-issued` and `agent-token-revoked` with the token id. No log line holds a secret or a hash.
- Deletion of a canvas cascades to its tokens.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Opaque token, SHA-256 hash stored (chosen) | Fast check of about 2 µs. Revocation takes effect at once. A database leak exposes no usable secret. | One database read per check | Meets every security target with the least code |
| JWT signed by the sync server | No database read per check | Revocation needs a deny list all the same. Key rotation and storage add work. The check costs about 60 times more. | A deny list removes the one gain |
| Keycloak client-credentials client per agent | Reuses the ADR-0013 token check | Each token needs a Keycloak admin call and admin rights for the sync server. The owner cannot manage clients from the Share panel. | Couples token life to an admin API and widens the sync server's rights |
| Reuse the owner's OIDC user token | No new code | The token expires in minutes. It carries every right of the owner across every canvas. It cannot be revoked alone. | Fails the one-canvas, one-role, and revocation needs |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Adds the `agent_tokens` table, the token store, the issue, list, and revoke routes, and the token branch in `onAuthenticate` and the REST checks |
| canvas-web | Adds an **Agents** section to the **Share** panel for the owner |
| e2e | Tests token issue, an agent edit, and revocation in a browser |

## Consequences

**Positive:**
- An owner grants an agent access to one canvas without sharing a personal sign-in.
- A revoked token stops working within 1 s, on every path.
- A copy of the database holds no usable token.

**Negative:**
- Each agent request reads the database once to check the token.
- A lost secret cannot be shown again. The owner revokes the token and issues a new one.
- Tokens that span canvases need a later row.

**Risks:**
- An owner pastes a secret into a shared place. The 90-day default expiry and revocation limit the harm.
- A caller guesses tokens. 256 random bits make a guess impractical, and each guess costs a request.

## Implementation notes

- `onAuthenticate` checks an agent token again after it reads the access version. A revocation during the first check then still closes the connection.
- The expiry timer runs in steps of the `setTimeout` maximum. A single capped timer would close a 90-day connection after about 24.8 days.
- An agent token on the `/members` and `/invites` routes gets 403 `not-member`. Agents never manage sharing.
- The new routes answer a malformed canvas id, token id, or body with 400 `invalid-body`. The sharing routes keep their earlier codes.

## Related ADRs

- ADR-0013 - depends-on
- ADR-0014 - depends-on
- ADR-0015 - depends-on
- ADR-0021 - related-to
