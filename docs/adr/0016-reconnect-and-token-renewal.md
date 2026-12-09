---
title: "ADR 0016: Reconnect and token renewal"
summary: "canvas-web renews the access token before each reconnect and reconnects within 5 s. The sync server refuses an expired token at once with invalid-token. The canvas stays mounted through an outage."
status: "accepted"
component: "canvas-web"
version: "0.6.0"
---
# ADR-0016 - Reconnect and token renewal

**Feature:** 0000006-sync-resilience
**Component:** canvas-web, sync-server
**Decided by:** agent
**Date:** 2026-12-09T21:57:00Z

## Context

Yjs applies each edit to the local document first. A tab that loses its link keeps its edits in memory. They sync once the provider reconnects.

The P0 spike found three gaps in the reconnect path.

**Stale token.** A token that expires during an outage breaks the reconnect:

1. `auth.ts` checks the token with `jose` and a 30 s clock tolerance (`CLOCK_TOLERANCE_SECONDS`). A token up to 30 s past its `exp` passes.
2. `onAuthenticate` in `index.ts` accepts it. The `connected` hook then sets the expiry timer to `max(expiresAt - now, 0)`. It fires at once.
3. The server closes with `token-expired`. The provider reconnects with the same token. The spike saw this loop about 20 times.
4. Once the token falls outside the tolerance, the server refuses it with `invalid-token`. The offline edits never reach the server.

**Stale token in canvas-web.** `AuthSession.getAccessToken()` in `auth.ts` returns the last token that `onUserLoaded` delivered. `oidcClient.ts` sets `automaticSilentRenew`, which runs on a timer. A timer that fires during the outage fails, and nothing retries before the provider reconnects. After the refusal the page asks for a reload, and the reload loses the edits.

**Slow reconnect.** `@hocuspocus/provider` 4.10 backs off up to `maxDelay` 30 s. It detects a half-open link only after `messageReconnectTimeout` 30 s without a message. It does not listen to the browser `online` event.

The provider accepts `token` as a function that returns a promise. It calls the function on every connect.

The y-protocols awareness checks every 3 s and renews the local state every 15 s. The provider counts that echo as a received message. An idle link can therefore go up to about 18 s without a message.

## Decision

**Server: refuse an expired token at once.**
- `createTokenVerifier` in `src/sync-server/src/auth.ts` refuses a token whose `exp` lies at or before the current time. It throws `InvalidTokenError("expired")`.
- The 30 s clock tolerance stays for `nbf` and `iat` only. It no longer extends `exp`.
- The verifier takes an injectable `now` function, so tests control the clock.
- `onAuthenticate` logs and throws `invalid-token` as today. No connection opens, so the `token-expired` close loop cannot start.
- The `connected` expiry timer stays for tokens that expire while a connection is open.

**Client: renew before reconnect.**
- `IdentityClient` gains `renew()`. `oidcClient.ts` implements it with `UserManager.signinSilent()`.
- `AuthSession.getAccessToken()` becomes async and takes a `forceRenewal` option. It renews when the token has less than 30 s left. The margin matches the server's former clock tolerance.
- `currentAccessToken()` returns the last token without renewal. The sharing API uses it, and `automaticSilentRenew` keeps it fresh while the link is up.
- Concurrent calls share one renewal promise.
- The provider asks for the token only after its socket opens, so renewal runs only when the sync server is reachable.
- If renewal fails while online, the page asks for a reload. The reload signs in again, and the local copy from ADR-0017 keeps the edits.
- If renewal fails while offline, the canvas stays and the session retries on the next connect or `online` event.
- An `invalid-token` refusal forces a renewal and authenticates again, up to 3 times in a row. After that, the page asks for a reload.
- `session.ts` passes `getAccessToken` as the provider `token`.
- `automaticSilentRenew` stays on for tokens that expire while the link is up.

**Client: reconnect settings.**
- An explicit `HocuspocusProviderWebsocket` holds `maxDelay` 5,000 ms and `messageReconnectTimeout` 10,000 ms. The session attaches the document provider to it.
- `session.ts` calls the provider `connect()` on the window `online` event.
- `session.ts` touches a `heartbeat` field in the local awareness state every 4 s while connected. The server echo keeps a healthy idle link under the 10 s timeout.

**Client: keep the canvas mounted.**
- An outage and a renewed token no longer lead to a reload. The canvas stays mounted and editable for owners and editors.
- `forbidden` and `origin` refusals keep their current behaviour.
- `session.ts` reports three link states: `connected`, `reconnecting`, and `offline`. `reconnecting` covers the time from a lost link to the first failed retry, and `offline` covers later retries.
- The page shows the link state and, in its own element, the count of unsynced changes. The count reads 0 while the link is up. The count is the number of local Yjs transactions since the server last acknowledged a sync. It covers transactions made since the page loaded. Edits that a reload restores from the local copy sync on reconnect but do not count.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep the 30 s tolerance and skip the expiry timer when `exp` has passed | Accepts tokens up to 30 s past `exp` | The server then serves a connection on an expired token | A token check must never pass an expired token |
| Drop the clock tolerance entirely | One-line change | Small clock skew on `nbf` and `iat` refuses fresh tokens | Skew tolerance still has value for issue times |
| Server closes with `token-expired` and the client renews on that reason | No server check change | The loop still runs until renewal lands, and each round opens a connection | An immediate refusal costs nothing and opens nothing |
| Rely on `automaticSilentRenew` alone | No client change | A renewal timer that fires during the outage fails and never retries before the reconnect | The spike reproduced exactly that failure |
| Reload on every `invalid-token` refusal | No renewal code | Every outage longer than the token lifetime costs a sign-in round trip | The reload stays the fallback when renewal fails |
| Provider defaults (30 s cap, 30 s timeout) | No change | An edit waits up to 30 s after the link returns | Breaks the 10 s reconnect target |
| A 10 s timeout without a heartbeat | No extra messages | Awareness renews every 15 s, so healthy idle links drop and reconnect | Causes needless reconnect churn |
| Renew, refuse at once, 5 s cap, 10 s timeout, `online` event (chosen) | Edits reach the server within 10 s of the link returning, with no loop | More states in `session.ts`, and one awareness message every 4 s per client | None |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | `auth.ts` refuses an expired token. `onAuthenticate` logs it as `invalid-token`. Tests cover the boundary. |
| canvas-web | `auth.ts`, `oidcClient.ts`, and `session.ts` renew before connect, change reconnect settings, and report link states. `CanvasPage.tsx` shows the link state and stays mounted. |
| e2e | Browser tests cut the link, expire the token, and check that the edits sync |

## Consequences

**Positive:**
- An outage of any length ends in a sync once the identity provider renews the token.
- The server never opens a connection on an expired token.
- Edits reach the server within 10 s after the link returns.
- Row 0000007 agents can reuse the same refuse-then-renew rule.

**Negative:**
- Each client sends one awareness message every 4 s. With 20 clients, the server relays about 100 small messages per second.
- A server clock that runs ahead of the issuer now refuses a token up to 30 s sooner than before. The 30 s renewal margin absorbs normal skew.
- An outage longer than the identity provider session makes silent renewal fail. The user must sign in again, and only the local copy from ADR-0017 keeps the edits.

**Risks:**
- The server does not echo awareness to the sender, so the heartbeat fails to keep idle links open. A unit test checks the echo. The fallback is a stateless ping that `onStateless` answers.
- Silent renewal needs third-party cookies for the hidden iframe in some browsers. The Keycloak test realm runs on the same site, and the browser tests cover it.

## Related ADRs

- ADR-0013 - extends
- ADR-0014 - related-to
- ADR-0017 - related-to
