---
title: "Security Report - 0000005-human-auth"
summary: "Security review of OIDC sign-in, token checks, canvas membership, the sharing API, read-only viewers, and the Origin allowlist."
---
# Security Report - Human sign-in and canvas access

**Skill:** [validate-and-accept](../../ravintio-north-star/skills/ravintio-validate-and-accept/SKILL.md)
**Feature:** 0000005-human-auth
**Version:** 0.5.0

> It is advisory. The review makes no code changes. All findings require human review before action.

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** sync-server, canvas-web, e2e, Keycloak test realm, Docker Compose, CI workflow
**Review Scope:** all, over `git diff origin/main...HEAD`

No critical or high finding exists. The agent rated each doubtful case upward and found four medium findings. A removal that landed during a connection's token check left that connection open (S-001). A script confirmed it, and P3 rework now closes such a connection. The first signed-in opener of a canvas from row 0000004 becomes its owner (S-002). The Compose stack carries test identity settings that must never reach production (S-003). Any signed-in user can still create unbounded canvases and content (S-004). Token checks, SQL, input parsing, the Origin allowlist, and viewer enforcement hold up.

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | auth | sync-server | `closeConnections` closes only tracked connections (`src/sync-server/src/index.ts:167-176`). A connection joins `tracked` in `connected` (`index.ts:260`), after `onAuthenticate` resolved its role (`index.ts:237`). A removal or role change between those points misses it. A scratch script delayed `resolveRole` by 300 ms and removed the editor meanwhile. `closeConnections` returned 0, the socket stayed open, and the removed editor's later write reached the owner. Access lasts until token expiry, at most 300 s (`accessTokenLifespan` in `deploy/keycloak/eventstorming-realm.json`). A demoted editor keeps write access the same way. | Keep a per-canvas, per-subject access epoch. `closeConnections` bumps it. `onAuthenticate` records it before `resolveRole`, and `connected` closes the connection when it changed. Add a test with a delayed store. | mitigated: an access version per canvas and member closes a connection whose access changed during its role lookup. `test/access-race.test.ts` covers it. |
| S-002 | medium | auth | sync-server | `resolveRole` claims any canvas id with no `canvases` row (`src/sync-server/src/access.ts:219-230`). Migration 002 adds no backfill (`src/sync-server/migrations/002_canvas_access.sql`). Every canvas from row 0000004 lives only in `canvas_documents`. The first signed-in holder of an old URL becomes owner, gets its content, and locks out every other user. ADR-0014 records the choice. New canvases use random UUIDs (`src/canvas-web/src/main.tsx:20`). | Before any shared deployment, backfill owners for existing `canvas_documents` rows, or refuse a claim when a document row exists. Log each legacy claim with a distinct event. | accepted (ADR-0014) |
| S-003 | medium | config | Compose, Keycloak | The only deployment file runs test identity settings. `KC_BOOTSTRAP_ADMIN_PASSWORD` falls back to `admin` (`docker-compose.yml:26`). Keycloak runs `start-dev` (`docker-compose.yml:21`). The realm sets `bruteForceProtected: false` and holds three users with `{name}-test` passwords. The public client `e2e-cli` allows the password grant (`directAccessGrantsEnabled: true`) with the `sync-server` audience. Ports bind to `127.0.0.1` (`docker-compose.yml:30`) and the README warns (`README.md:31,155`). Exposure of port 8080 would hand an attacker the admin console and every account. | Accept for local runs and CI. Before production, use a separate realm with no test users or `e2e-cli`. Turn on brute-force protection, run `start` with a database and TLS, and require `${KEYCLOAK_ADMIN_PASSWORD:?}`. | accepted (dev and CI only) |
| S-004 | medium | auth | sync-server | Sign-in now gates every connection, which narrows prior S-002. Any realm user can still claim unlimited canvas ids (`access.ts:219-223`). Any editor can write unvalidated Yjs content within the 1 MiB message cap (`index.ts:76,198`). The API and the token check have no rate limit (`src/sync-server/src/api.ts:248-285`). | Add per-user canvas quotas, per-canvas size limits, and update validation (backlog 0000013, row 0000007). Add a per-subject rate limit on claims and API calls. | partly mitigated |
| S-005 | low | config | sync-server, canvas-web | Transport defaults are clear text. `OIDC_ISSUER` and `OIDC_JWKS_URL` use `http://` (`docker-compose.yml:50,52`). canvas-web falls back to `ws://{hostname}:1234` (`src/canvas-web/src/main.tsx:26`). The realm sets `sslRequired: external`. Bearer tokens cross the wire unencrypted off loopback. | Require `https://` issuer and JWKS URLs and a `wss://` sync URL outside local runs. Have `main.ts` refuse a non-HTTPS issuer unless a dev flag is set. | accepted (dev only) |
| S-006 | low | data-exposure | canvas-web | oidc-client-ts keeps the user, with access and refresh tokens, in `sessionStorage` (`src/canvas-web/src/oidcClient.ts:30`). Any script on the origin can read it. nginx sends no `Content-Security-Policy` (`src/canvas-web/nginx.conf`). No XSS sink exists today (S-020). | Add a strict CSP and `X-Content-Type-Options` in `nginx.conf`. Consider an in-memory store with silent renewal through the Keycloak session. | not mitigated |
| S-007 | low | data-exposure | sync-server | `GET /api/v1/canvases/{canvasId}/members` returns every member's subject and email and every pending invite email to any member, viewers included (`api.ts:177-195`). REQ-004 and ADR-0015 choose this. | Accept. Revisit if canvases gain many viewers from outside the team. | accepted |
| S-008 | low | auth | sync-server | Hocuspocus drops a viewer's document updates but still relays its awareness messages to every client. Each message may hold up to 1 MiB (`index.ts:198`). canvas-web never reads awareness, so the effect is bandwidth only. | Drop awareness from read-only connections in a `beforeHandleAwareness` hook, or cap its size. | not mitigated |
| S-009 | low | auth | sync-server | Revocation lives in one process. `tracked` is an in-memory set (`index.ts:149`), so a second instance would miss closures. A Keycloak logout or account disable leaves open connections until token expiry (`index.ts:262-268`). | Accept for one instance. Use a shared channel such as PostgreSQL `LISTEN/NOTIFY` before scaling out. | accepted |
| S-010 | low | auth | sync-server | `callerRole` answers 404 for an unclaimed canvas and 403 for a claimed one (`api.ts:160-166`). Any signed-in user can test whether a canvas id exists. Random UUIDs make guessing impractical. | Answer 404 for both cases. | accepted |
| S-011 | low | auth | sync-server | The verifier checks issuer and audience but not `azp` (`src/sync-server/src/auth.ts:70-76`). Any realm client with the audience mapper mints accepted tokens, including `e2e-cli` through the password grant. | Remove `e2e-cli` from any production realm, or check `azp` against an allowlist. | accepted (test realm) |
| S-012 | low | dependency | Compose, CI | `keycloak/keycloak:26.4` comes from Docker Hub by tag with no digest (`docker-compose.yml:20`). CI pulls the same tag (`.github/workflows/ci.yml:66,94`). | Pin a digest, or use `quay.io/keycloak/keycloak` with a digest. | accepted |
| S-013 | informational | auth | sync-server | The verifier pins `RS256` and `ES256` (`auth.ts:8`). It checks issuer, audience, `sub`, and `exp` with 30 s tolerance (`auth.ts:70-76`). It refuses tokens over 8,192 characters or not in compact form first (`auth.ts:65-66`). jose `createRemoteJWKSet` caches keys and limits refetches (`auth.ts:56-58`). ID tokens lack the audience (`id.token.claim: false`). Tests cover each refusal (`test/auth.test.ts:30-79`). | none | mitigated |
| S-014 | informational | data-exposure | sync-server, canvas-web | The provider sends the token in a Hocuspocus auth message, not the URL (`src/canvas-web/src/session.ts:93`). The API reads only the `Authorization` header (`api.ts:125-128`). No log holds a token (`index.ts:224-233`, `api.ts:149-158`). Error messages carry the jose code only (`auth.ts:77-81`). | none | mitigated |
| S-015 | informational | injection | sync-server | Every query binds its values (`access.ts:208-372`). The tables check the canvas id pattern, role values, email length, and lower case (`002_canvas_access.sql:2-23`). | none | mitigated |
| S-016 | informational | injection | sync-server | `matchRoute` decodes each segment and rejects a bad encoding with 400 (`api.ts:44-50`). It checks the canvas id pattern, a single-`@` email with no spaces or control characters, and a subject length (`api.ts:75-88`). The API checks the token before it reads a body (`api.ts:173,217`). The body reader checks `Content-Type`, the declared length, and the streamed length against 4,096 bytes (`api.ts:92-111`). The role body takes exactly one key (`api.ts:113-123`). Tests cover bad paths and bodies (`test/api.test.ts:356,389`). | none | mitigated |
| S-017 | informational | config | sync-server | The WebSocket and the API compare Origin exactly against `ALLOWED_ORIGINS` (`index.ts:93-97,211-215`, `api.ts:252-258`). The server refuses to start without the list (`src/sync-server/src/main.ts:325-328`). A request with no Origin passes but still needs a bearer token. No cookie carries credentials, so cross-site requests gain nothing. Preflight answers only listed origins and never sends `Access-Control-Allow-Credentials` (`api.ts:259-265`). | none | mitigated |
| S-018 | informational | auth | sync-server | Every API route checks membership, and every change checks the owner role (`api.ts:174,198`). A viewer connection sets `readOnly` (`index.ts:254`). Hocuspocus 4.10.0 then drops sync step 2 and update messages. A test proves the owner never receives a viewer's update (`test/sync-server.test.ts:253`). Removal and role change close live connections (`api.ts:205,226`), apart from S-001. | none | mitigated |
| S-019 | informational | auth | sync-server | An invite converts only when `email_verified` is exactly `true` (`auth.ts:90`, `access.ts:78-80`). Deleting the invite first stops a double accept (`access.ts:246`). `putInvite` locks the canvas row (`access.ts:322`). The claim insert settles first-opener races (`access.ts:219-221`). Registration is off in the realm. Safety depends on the identity provider's email verification. | Keep `trustEmail` off for any brokered provider in production. | mitigated |
| S-020 | informational | injection | canvas-web | The Share panel and user menu render emails, subjects, and names as React text (`src/canvas-web/src/SharePanel.tsx:98-119`, `src/canvas-web/src/UserMenu.tsx:11`). No `innerHTML` or `dangerouslySetInnerHTML` exists. `safeReturnPath` refuses `//` and non-path values (`src/canvas-web/src/auth.ts:46-54`). The page shows only known denial reasons (`session.ts:14-24`). | none | mitigated |
| S-021 | informational | data-exposure | sync-server | Logs hold canvas ids, subjects, roles, and socket ids, never emails or tokens (`access.ts:106,120,267,269`, `index.ts:171,264,269`). Owner actions log the actor only (`api.ts:204,213,225,232`). Error bodies hold fixed codes, and a 500 says `server-error` (`api.ts:273-282`). A test checks that no email or token reaches a log (`test/api.test.ts:428`). | none | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile at HEAD | none (`pnpm audit --prod` and `pnpm audit` exit 0 with "No known vulnerabilities found") | none | none |
| `jose` | 6.3.1 | none | none | none |
| `oidc-client-ts` | 3.5.0 | none | none | none |
| `pg` | 8.23.1 | none | none | none |
| `@hocuspocus/server` | 4.10.0 (range `^4.10.0`) | none | none | Pin the exact version, as `jose` and `pg` are |
| `keycloak/keycloak` image | 26.4 tag | not scanned | unknown | Scan the image and pin a digest (S-012) |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Removed member keeps writing | Reconnect loop during the owner's removal | sync-server | low | medium | Closure on removal, expiry timer | None. The access version closes connections in the token check (S-001). |
| Legacy canvas takeover | Signed-in user opens an old canvas URL | sync-server | medium | medium | Random UUID ids | No owner backfill (S-002) |
| Identity provider takeover | Exposed port 8080 with `admin` password | Keycloak | low | high | Loopback bind, README warning | Test settings in the only stack (S-003) |
| Forged or replayed token | Crafted JWT or another client's token | sync-server | low | high | Alg pin, issuer, audience, expiry | No `azp` check (S-011) |
| Cross-site socket or API use | Foreign page in the user's browser | sync-server | medium | medium | Exact Origin allowlist, bearer tokens only | none |
| Token theft from the browser | Script injection on the canvas origin | canvas-web | low | high | React text rendering | No CSP (S-006) |
| Resource exhaustion | Signed-in user claims many canvases | sync-server | medium | medium | Sign-in, 1 MiB message cap | No quota or rate limit (S-004) |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 Forged or expired token opens a canvas | Mitigated. `auth.ts:62-85` checks form, signature, algorithm, issuer, audience, and expiry. `test/auth.test.ts:30-79` and `test/sync-server.test.ts:176` cover each refusal. |
| R-002 Removed member keeps a connection | Mitigated. `api.ts:205,226` close live connections and `index.ts` closes at expiry. The access version closes a connection whose access changed during the token check (S-001). |
| R-003 Viewer writes through a modified client | Mitigated. `index.ts:254` sets `readOnly`, and Hocuspocus drops the updates. `test/sync-server.test.ts:253` proves it. Awareness still relays (S-008). |
| R-004 Invite reaches the wrong account | Mitigated. `auth.ts:90` and `access.ts:78-80,240-248` require a verified matching email. It depends on the provider's verification (S-019). |
| R-005 Test passwords and admin default in the repo | Accepted. Loopback binds (`docker-compose.yml:30,55,68`) and `README.md:31` hold. Production changes listed in S-003. |
| R-006 Another page reaches the sync server | Mitigated. `index.ts:211-215` and `api.ts:252-258` enforce the exact allowlist, and `main.ts:325-328` refuses an empty one. |
| R-007 Keycloak slows CI | Mitigated. `ci.yml:65-66,93-94` start Keycloak with `--wait` on its health check. |
| R-008 Sign-in adds perf noise | Mitigated. `src/e2e/perf/scenario.ts:39` signs in before the timed loop. Node clients use `createTokenSource` (`src/e2e/auth/tokens.ts:23-52`). |
| R-009 Two first openers both claim | Mitigated. `access.ts:219-221` uses `on conflict do nothing`. `test/access.test.ts:38` covers it. |
| R-010 Member emails persist | Mitigated. `canvas_members` keeps subject, verified email, and role only (`002_canvas_access.sql:8-15`). Removal deletes the row (`access.ts:357-372`). Members see each other's emails (S-007). |
| R-011 Key set fetch fails | Mitigated. jose caches the key set (`auth.ts:56-58`). A failure refuses the connection and logs `auth-error` (`index.ts:224-233`). |
| R-012 Docker Hub image drifts | Not mitigated. The tag has no digest (S-012). |

## Recommendations

Ordered by priority:

1. Backfill owners for legacy canvases, or refuse claims where a document row exists, before any shared deployment (S-002).
2. Build a production identity set-up. Use a new realm without test users or `e2e-cli`, with brute-force protection, `start` mode, TLS, and a required admin password (S-003, S-011).
3. Require `https` and `wss` endpoints outside local runs (S-005).
4. Add canvas quotas, update validation, and rate limits (S-004).
5. Add a CSP to `nginx.conf` (S-006), and drop viewer awareness (S-008).
6. Pin the Keycloak image digest and the Hocuspocus version (S-012).

No critical or high finding is open.
