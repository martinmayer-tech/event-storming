---
title: "Verification Report - 0000005-human-auth"
summary: "Each acceptance criterion, verified by running the software."
---
# Verification Report - 0000005-human-auth

## What ran

- Keycloak 26.4 served the `eventstorming` test realm at `http://localhost:8080`. The access token lifespan stayed at 300 s.
- A fresh PostgreSQL database `verify0005` held the data. The agent created it for this run and dropped it afterwards.
- `tsx src/main.ts` started the sync server on port 1270. It used `OIDC_ISSUER=http://localhost:8080/realms/eventstorming` and the Keycloak key set over `127.0.0.1`. `ALLOWED_ORIGINS` held `http://127.0.0.1:5180`.
- Vite served `canvas-web` on `127.0.0.1:5180` with `VITE_SYNC_URL=ws://127.0.0.1:1270` and `VITE_OIDC_AUTHORITY` set to the realm.
- Playwright scripts drove Chromium with a device scale factor of 1. Each user had a separate browser context. The scripts typed into the Keycloak form and clicked through the app.
- Node scripts used `HocuspocusProvider` with tokens from the `e2e-cli` password grant. A WebSocket wrapper set the `Origin` header where a check needed one.
- A second `main.ts` process on port 1271 used `ALLOWED_ORIGINS=http://localhost:5173`, as REQ-006 states.
- A harness process started `createSyncServer` on port 1272 with a local key set from `createTestKeys`. Node clients ran in a separate process. REQ-002 names this setup.
- `curl` called the sharing API. `psql` read `canvases`, `canvas_members`, `canvas_invites`, and `canvas_documents`.
- Three short starts checked the exit on a missing `OIDC_ISSUER`, a missing `ALLOWED_ORIGINS`, and an empty origin list.
- The container restarted during the first attempt. The agent dropped and recreated the database and repeated every check from the start.
- The agent stopped every process by PID and dropped `verify0005`.

## Results

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 sign-in opens the canvas | Browser click-through | verified | Alice opened `/`. The browser went to the Keycloak page "Sign in to EventStorming (test realm)". After sign-in the page sat at `/c/49bc1fa9-9789-495e-b418-a23f14d71633` with that id as the heading. The user menu read "alice". A second run opened `/c/verify-renew` directly and returned to that path. Carol opened `/c/{canvasId}` signed out and landed back on the same canvas. |
| REQ-001 AC-2 sign out ends the session | Browser click-through | verified | Alice clicked **Sign out**. The browser landed on the Keycloak `openid-connect/auth` page with a username field. A new visit to the canvas URL went to the same sign-in page with username and password fields. |
| REQ-001 AC-3 the token renews before expiry | Browser held open for 314 s | verified | The first token expired at 21:15:46. After 247 s session storage held a new token that expired at 21:19:46. The page stayed on `/c/verify-renew` with status "Connected" and no alert. The only Keycloak navigation was the first sign-in. The realm kept its 300 s lifespan rather than a shorter one. |
| REQ-002 AC-1 a valid token opens the canvas | Local key set harness, Node clients | verified | A seed client wrote sticky `s1`. A second client with a locally signed token got scope `read-write`. It received `{"s1":"seeded"}`. Against Keycloak, an `e2e-cli` token with audience `sync-server` also got `read-write` and synced. |
| REQ-002 AC-2 the server refuses a bad token | Local key set harness, then the Keycloak-backed server | verified | The harness refused no token, a malformed token, a forged signature, audience `other-api`, and a token expired 120 s before. Each attempt failed with `invalid-token`. The log gained exactly 5 `{"event":"rejected","reason":"invalid-token"}` lines. The Keycloak-backed server refused an empty token, `not-a-jwt`, a tampered signature, and an `admin-cli` token without `aud`. It also refused a real token 36 s past expiry. Each gave one `invalid-token` line. |
| REQ-002 AC-3 token expiry closes the connection | Local key set harness with a 2 s token | verified | The server logged `token-expired` and closed the socket with code 4401 at 21:13:39. The seed client added `s2` during the gap. The provider asked for a fresh token about 1 s later and authenticated again. It synced and held `s2`. In the browser, the server closed alice's socket at 21:15:46.002 and she reconnected at 21:15:47.028. |
| REQ-003 AC-1 the first opener becomes the owner | 10 races, Node clients, `psql` | verified | Bob and carol opened 10 new canvas ids at the same moment. Each race gave one `granted` and one `forbidden`. Bob won 9 races and carol won 1. Each canvas had 1 `canvases` row and 1 `owner` member. In race 1 the claim and the refusal came 12 ms apart. |
| REQ-003 AC-2 the server refuses a non-member | Browser click-through, server log | verified | Bob signed in and opened alice's canvas. The page showed "You do not have access to this canvas. Ask its owner to share it with you." The log held `"reason":"forbidden"` with bob's subject. |
| REQ-003 AC-3 membership survives a restart | SIGTERM, restart, Node clients | verified | Canvas `restart-check` had owner alice and editor bob. The agent stopped the server and started it again on the same database. Alice got `read-write` as owner. Bob got `read-write` as editor. Carol got `forbidden`. |
| REQ-004 AC-1 an invite becomes membership | Browser click-through, `psql` | verified | Alice clicked **Share**, typed `bob@example.test`, chose Editor, and clicked **Invite**. The panel listed "bob@example.test editor, invited". Bob reloaded and got the add form. Bob's sticky reached alice, and alice's sticky reached bob. The panel then listed bob as editor with no pending invite. `canvas_invites` held 0 rows. |
| REQ-004 AC-2 removal closes the connection | Browser click-through, server log | verified | Alice clicked **Remove** at 21:10:50.590. The server logged `connection-closed` with reason `access-changed` at 21:10:50.647, 57 ms later. Bob's reconnect at 21:10:51.681 got `forbidden`. Bob's page showed the access message. |
| REQ-004 AC-3 the API refuses bad calls | `curl` | verified | Editor bob's `PUT .../invites/dave%40example.test` gave 403 `not-owner`. The same call with no token gave 401 `invalid-token`. Alice's call with role `admin` gave 400 `invalid-role`. `GET` and `PUT` on `no-such-canvas-0005` gave 404 `canvas-not-found`. Alice's removal of herself gave 409 `is-owner`. |
| REQ-005 AC-1 the server drops viewer updates | Node clients, `psql` | verified | Carol connected with scope `readonly` and alice with `read-write`. Carol set a sticky locally. After 2.5 s alice still had 3 stickies and no viewer sticky. A fresh alice client also had 3. The stored state held the owner's text but not "viewer tried this". |
| REQ-005 AC-2 the viewer interface offers no edits | Browser click-through | verified | Carol's page showed the "View only" badge. It had no add form, no Edit or Delete buttons, no Import button, and no file input. A mouse drag on the canvas left both sticky positions at (40, 40) and (280, 40). Carol's Share panel listed members with no invite form and no Remove buttons. |
| REQ-005 AC-3 a viewer exports and follows changes | Browser click-through, download | verified | Alice added "Owner adds while viewer watches". Carol's list showed it. Carol clicked **Export JSON** and got `49bc1fa9-9789-495e-b418-a23f14d71633.json`. The file held all 3 stickies, including the new one. |
| REQ-006 AC-1 a listed origin connects | Node client and `curl` on port 1271 | verified | A client with origin `http://localhost:5173` got `read-write` and synced. The members call answered 200 with `Access-Control-Allow-Origin: http://localhost:5173` and `Vary: Origin`. The preflight answered 204 with the same origin header. |
| REQ-006 AC-2 the server refuses a foreign origin | Node client and `curl` on port 1271 | verified | A WebSocket with origin `http://evil.example` failed with reason `origin`. So did `http://localhost:5173.evil.example`. The API and the preflight answered 403 `{"error":"origin"}` with no CORS headers. The log held `{"event":"rejected","reason":"origin"}` for each attempt. It never held the header value. |
| REQ-006 AC-3 a request without an origin still needs a token | Node client and `curl` on port 1271 | verified | A client with no `Origin` header and no token failed with `invalid-token`. The log showed `invalid-token`. The same client with a valid token got `read-write`. The API with no origin and no token answered 401. |
| REQ-002 missing `OIDC_ISSUER` | Start without the variable | verified | Exit code 1. Stderr held `{"event":"auth-config-missing","reason":"OIDC_ISSUER is not set"}`. |
| REQ-006 missing or empty `ALLOWED_ORIGINS` | Start without the variable, then with `" , "` | verified | Both starts exited with code 1. Stderr held `{"event":"origin-config-missing","reason":"ALLOWED_ORIGINS is not set"}`. |

## Extra observations

- The **Share** panel opens to the left of the **Share** button. With the short canvas id `verify-shot`, the **Invite** button sat at x = -47 px. Playwright reported it outside the viewport and could not click it. The Email and Role labels were also clipped. With a 36-character generated id the panel fitted. This was a layout defect for short canvas ids. P3 rework now places the open panel in the page flow on its own row. A new e2e check confirms that **Invite** stays inside the viewport for a 5-character id.
- Bob's page showed the access message 1,363 ms after the click. The server closed the socket in 57 ms. The provider's reconnect delay accounts for the rest.
- The server accepts a token up to 30 s past expiry, as ADR-0013 allows. The real expired token was 36 s past expiry when the server refused it.
- The sync server logs never held an email address or a token. No browser console line held a token or an authorisation code.
- A PID recorded from `npx` named the wrapper, not the server. The first restart attempt therefore failed with `EADDRINUSE`. The agent stopped the real server process and repeated the restart. This affected only the verification run.
