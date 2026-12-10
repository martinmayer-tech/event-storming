---
title: "Verification report - 0000007-agent-api"
summary: "P3 execution verification of the agent API. The agent ran the sync server, canvas-web, a real browser, and Node agents against Keycloak and PostgreSQL. All 12 acceptance criteria pass."
---
# Verification report - 0000007-agent-api

Date: 10 Dec 2026, 03:27 to 03:40 UTC. Branch head: `769787d`.

## What ran and how

| Process | How it started | Settings |
|---------|----------------|----------|
| PostgreSQL 16 | Already running on `127.0.0.1:54329` | The agent created database `verify0007` and dropped it at the end |
| Keycloak 26 | Already running in Docker on port 8080 | Test users alice, bob, and carol |
| sync-server | `tsx src/main.ts` in `src/sync-server` | `PORT=1270`, `DATABASE_URL` on `verify0007`, `OIDC_ISSUER`, `OIDC_JWKS_URL`, `ALLOWED_ORIGINS=http://127.0.0.1:5180` |
| canvas-web | `vite --port 5180 --strictPort --host 127.0.0.1` | `VITE_SYNC_URL=ws://127.0.0.1:1270`, `VITE_OIDC_AUTHORITY` on Keycloak |
| Browser | Playwright Chromium, headless | Real Keycloak sign-in through the login form |
| Agents | Node scripts run with `tsx` | `fetch`, `ws` 8.23.2, `@hocuspocus/provider`, and `board-model` |

The server log shows three migrations applied, including `003_agent_tokens`, and storage `postgres`. The agent restarted the server once with SIGTERM between scenario 1 and scenario 2. Each Node agent got human tokens through the `e2e-cli` password grant. Each agent token came from the browser **Share** panel or from the owner route.

Scripts and raw output sit in the scratchpad at `/tmp/claude-0/s/254905690561/scratchpad/verify7/`. Files `s1.out` to `s4.out`, `s5` route probe output `routes.tsv`, and `s6.json` hold the evidence. The agent stopped every process it started, by pid, at the end.

## Results

| Criterion | Outcome | Key evidence |
|-----------|---------|--------------|
| REQ-001 AC-1 owner issues and lists | verified | List `200 []`. Panel issue, **Copy** matches the field, 47 characters, pattern match. 90 days. Row holds the SHA-256 hash only. |
| REQ-001 AC-2 owner only, 20 tokens | verified | 21st token `409 token-limit`. Editor `403 not-owner` and agent `403 human-only` on all three routes. Bob sees no **Agents** section. |
| REQ-001 AC-3 revoke and restart | verified | Panel revoke closed the stream with 4401 in 35.7 ms and the Yjs socket in 34.9 ms. Next REST `401 invalid-token`. Same after restart. |
| REQ-002 AC-1 every sticky action | verified | `200 []`, 201, 200, 200, 204, then `404 sticky-not-found`. REST to Yjs p95 6.85 ms over 100 writes. |
| REQ-002 AC-2 bad input and viewer | verified | Viewer `403 read-only`. 600 characters `400 invalid-sticky`. Bad file `400 invalid-canvas-file`. No new sticky. |
| REQ-002 AC-3 export, import, OpenAPI | verified | Import gives `{"imported": 2, "skipped": 1}`. All 16 answered routes appear in `openapi.yaml`. All 15 `/api/v1` routes appear in `docs/agent-api.md`. |
| REQ-003 AC-1 snapshot | verified | `?token=` stream on an empty canvas sends `{"type":"snapshot","stickies":[]}`. A 3-sticky snapshot equals `GET .../stickies` in order. |
| REQ-003 AC-2 actor per change | verified | Order added, updated, deleted. Actors human alice, REST token id, Yjs token id. p95 5.8 ms REST and 0.85 ms Yjs over 100 writes. |
| REQ-003 AC-3 lost access closes stream | verified | Revoked token stream 4401 in 35.7 ms. Removed member stream 4401 in 47.0 ms. Over 1 MiB closes with 1009. Other messages get no reply. |
| REQ-004 AC-1 forged Yjs updates | verified | 9 forged updates and 1 offline SyncStep2 each got the `invalid-update` close. Observer, REST, and stored state stayed unchanged. |
| REQ-004 AC-2 browser reload prompt | verified | The prompt shows 26 ms after the forged frame. The page sent 0 frames in the next 6 s. |
| REQ-004 AC-3 cost and old data | verified | A 2,000-sticky canvas with a stored 600-character sticky loads. 200 updates apply. Check p95 0.03 ms in plain Node. |

## Detail per criterion

### REQ-001 AC-1: the owner issues and lists a token

- Method: browser and API. Alice signed in through Keycloak at `/c/s1-e3e50615c2` and became owner.
- Before any token, `GET .../agent-tokens` with alice's OIDC token returned 200 with `[]`.
- In the **Share** panel, alice typed "Summariser", picked editor, and pressed **Add agent**.
- She pressed **Copy**. The clipboard text equalled the shown field, held 47 characters, and matched `^esa_[A-Za-z0-9_-]{43}$`.
- After **Done**, the token field count was 0 and the page HTML no longer held the secret.
- A later list returned one entry with keys `createdAt`, `createdBy`, `expiresAt`, `id`, `name`, and `role`. The raw body never held the secret.
- `expiresAt` fell exactly 90 days after `createdAt`. `createdBy` equalled alice's subject.
- The `agent_tokens` row held a 32-byte `token_hash` equal to SHA-256 of the secret. No column held the secret or its body.
- A token issued with `expiresInDays: 1` got an expiry 1 day out.

### REQ-001 AC-2: only the owner manages tokens, up to 20

- Method: API and two browsers on canvas `s2-...`. Alice invited bob as editor, and bob opened the canvas.
- Alice issued 20 tokens with 201 each. The 21st got `409 token-limit`.
- After one revocation (204), a new token fitted (201). The next got 409 again. Revoked tokens stop counting.
- The panel showed "This canvas already holds 20 agent tokens." on a 21st try.
- Bob, an editor member, got `403 not-owner` on list, create, and revoke.
- An agent token got `403 human-only` on list, create, and revoke. Carol, a non-member, got `403 not-member`.
- Bob's **Share** panel listed the members but held no **Agents** region and no **Agent name** field. Alice's panel held one.
- Nine bad create bodies each got `400 invalid-body`. These covered an empty name, 65 characters, role `owner`, days 0, 366, 1.5, an extra field, a control character, and bad JSON.

### REQ-001 AC-3: revocation closes connections and survives a restart

- Method: the Summariser token held an open Yjs provider and a `?token=` stream. Alice then pressed **Revoke Summariser** in the panel.
- The stream closed with code 4401, reason `access-changed`, 35.7 ms after the click.
- The Yjs provider reported a close 34.9 ms after the click. The provider first reports code 1000 with reason `access-changed`.
- A separate run read the raw socket close of a Yjs agent on an API revoke. It saw code 4401, reason `access-changed`, after 5.1 ms.
- The panel showed "Revoked Summariser.". The next REST request got `401 invalid-token`. The provider's reconnect got `invalid-token` too.
- Another token on the same canvas still got 200.
- After a SIGTERM restart, the revoked token got `401 invalid-token` on REST and on the stream upgrade. Its Yjs connection failed with `invalid-token`.
- The unrevoked token still got 200 on REST and synced over Yjs. The owner list still held the two live tokens.
- The log holds `agent-token-issued` and `agent-token-revoked` lines with the token id only.
- A token whose `expires_at` the agent moved into the past got `401 invalid-token`. A stream open at expiry closed with 4401 `token-expired` after 2,999 ms.

### REQ-002 AC-1: an agent runs every sticky action

- Method: the browser-issued Summariser token on an empty canvas, plus a Yjs client on a second editor token.
- `GET .../stickies` returned 200 with `[]`.
- POST returned 201. GET returned 200. A PATCH of `x`, `y`, and `kind` returned 200 with `x 640`, `y 360`, `kind command`.
- The Yjs client held the patched sticky. DELETE returned 204, and the Yjs client lost the sticky.
- A GET of the deleted id returned `404 sticky-not-found`.
- Over 100 REST POSTs, the time from request to the Yjs client update had median 4.02 ms, p95 6.85 ms, and max 8.9 ms.
- A second browser-issued token ran every route in scenario 6. It covered list, add, read, text edit, move and re-kind, export, delete, and import. Alice's page showed each result.

### REQ-002 AC-2: bad input and viewer writes fail

- Method: a viewer token and an editor token on one canvas with one sticky.
- The viewer got `403 read-only` on POST, PATCH, DELETE, and import.
- The editor got `400 invalid-sticky` for 600 characters of text. Text of exactly 500 characters got 201.
- A bad kind, a missing `x`, a string `x`, a 501-character PATCH, and an empty PATCH each got `400 invalid-sticky`.
- A malformed sticky id got `400 invalid-body`. A 5,000-byte body got `400 body-too-large`.
- Imports with a wrong format, version 2, or a 600-character sticky each got `400 invalid-canvas-file`.
- The canvas held 1 sticky before and 2 after. The only addition was the valid 500-character sticky.
- A viewer Yjs client synced, then wrote a sticky locally. The server dropped it, and the canvas count stayed at 2.

### REQ-002 AC-3: export, import, and the OpenAPI file agree

- Method: alice added 3 stickies to a source canvas. A viewer token exported it with 200.
- The file held `format eventstorming-canvas`, version 1, `canvasId`, `exportedAt`, and 3 stickies.
- An editor token imported one sticky into the target first, then imported the whole file. The answer was 200 with `{"imported": 2, "skipped": 1}`.
- A repeat import gave `{"imported": 0, "skipped": 3}`. The target held One, Two, and Three.
- The agent probed 20 paths with 6 methods each, plus WebSocket upgrades. The server answers 15 `/api/v1` routes and `GET /health`.
- `openapi.yaml` (version 0.7.0) holds all 16. `docs/agent-api.md` holds all 15 `/api/v1` routes. It omits `GET /health`, which `docs/api-index.md` covers.
- The served `openapi.yaml` is byte-identical to `plan/current/openapi-spec.yaml`.

### REQ-003 AC-1: a new stream gets a snapshot

- Method: a viewer agent token opened the stream with `?token=` on an empty canvas.
- The first message was `{"type":"snapshot","stickies":[]}`.
- On a second canvas with 3 stickies, the snapshot held 3 stickies. It equalled `GET .../stickies` byte for byte, in the order Zeta, Alpha, Mid.
- Refused upgrades: an unknown token got `401 invalid-token`, an empty token got 401, and a non-member got `403 forbidden`.

### REQ-003 AC-2: each change arrives with its actor

- Method: a viewer token held a stream with the `Authorization: Bearer` header.
- Alice added "Browser sticky" in the page. The REST token edited its text. The Yjs token deleted it with `deleteSticky`.
- The stream received `sticky.added`, `sticky.updated`, and `sticky.deleted` in that order.
- Actors: `{"kind":"human","id":<alice subject>}`, then the REST token id, then the Yjs token id. Each matched.
- `sticky.updated` held only `{"text":"Edited by REST"}` under `changes`.
- Over 100 REST PATCHes, request to message had median 3.29 ms and p95 5.8 ms.
- Over 100 Yjs updates, local change to message had median 0.34 ms and p95 0.85 ms.
- Over 20 browser adds, click to message had median 36.9 ms and p95 51.3 ms. The first browser add took 305.8 ms.

### REQ-003 AC-3: lost access closes the stream

- Method: the Summariser token and bob both held a stream. Alice revoked the token, then removed bob, both in the panel.
- The token stream closed with 4401 `access-changed` 35.7 ms after the click.
- Bob's stream closed with 4401 `access-changed` 47.0 ms after the click. His Yjs socket closed after 46.4 ms.
- `{"type":"ping"}` got `{"type":"pong"}`. A protocol ping got a pong frame.
- `{"type":"hello"}`, plain text, and a binary frame got 0 replies within 1 s.
- A message of 1 MiB plus 1 byte closed the socket with 1009 in 4.8 ms. A message of exactly 1 MiB left it open.

### REQ-004 AC-1: a forged Yjs update never reaches the canvas

- Method: an observer Yjs client seeded 2 stickies. A forger client on another editor token then sent one forged update per fresh connection.
- Forgeries: 600-character text, `x` of `Infinity`, a new sticky with `x` of `Infinity`, `x` of `NaN`, an unknown kind, and an extra root map.
- Also refused: a deleted `text` field, a non-UUID key, and a negative `createdAt`.
- Each got a document close with reason `invalid-update` within 0.8 ms to 1.9 ms.
- An offline doc with a 600-character sticky connected and sent it in SyncStep2. It got the same close after 3.6 ms.
- After each forgery, the observer's `listStickies` and the REST list equalled the baseline.
- The observer received 0 updates during all ten forgeries. The stored row decoded to the same roots and stickies after the storage debounce.
- Alice's page still listed 2 stickies. A valid Yjs write and a REST POST afterwards both applied.
- The log holds one `update-refused` line per refusal with the canvas id, subject, and rule. No line holds sticky text.

### REQ-004 AC-2: the browser treats a refusal as final

- Method: Playwright routed alice's sync socket through a tap. The tap sent a forged 600-character update on the page's own socket.
- The page showed "The server refused a change from this page. Reload the page to continue." 26.2 ms later.
- The canvas controls left the page. The page had sent 5 frames before the refusal and 0 in the next 6 s. It opened no new socket.
- A viewer agent on that canvas held only "Valid sticky". After a reload, the page connected and listed "Valid sticky".

### REQ-004 AC-3: the check is fast and spares old data

- Method: the agent wrote a stored document straight into `canvas_documents` before any client opened it. It held 1,999 valid stickies and one with 600 characters.
- Alice opened it in the browser in 1,438 ms and saw 2,000 list items. REST listed 2,000 stickies, with the 600-character text intact.
- A writer Yjs client sent 200 valid updates to other stickies. An observer received each with p95 1.49 ms. REST showed all 200 applied.
- The writer got no close. A PATCH of `x` alone on the old sticky got `400 invalid-sticky`. A PATCH with valid text got 200, as the docs state.
- Check cost, outside Vitest: a plain Node 22.23.5 script loaded `updateCheck.ts` with the same 2,000-sticky state.
- It timed `beforeSync` for 200 edit updates after 20 warm-up runs. Median 0.01 ms, p95 0.03 ms, max 0.08 ms.
- 200 new-sticky updates gave p95 0.02 ms. None of the 400 valid updates got refused.

## Extra observations

1. The Yjs provider reports a revocation twice. It first reports code 1000 with reason `access-changed`, then the socket close 4401. An agent that reads only the first code sees 1000.
2. Each refusal writes two log lines. One is the JSON `update-refused` line. Hocuspocus adds a plain-text line, "closing connection ... because of exception". The design promises one line per refusal.
3. A refusal costs far more than a pass. On 2,000 stickies, a refusal with its shadow rebuild took median 21.6 ms and p95 26.3 ms. A forged client can reconnect and repeat, and no rate limit exists.
4. Every path outside `/api` answers 200 "Welcome to Hocuspocus!" for every method, including `POST /health`. This predates the feature.
5. A WebSocket upgrade on any path opens a Hocuspocus socket. Paths such as `/health` and `/api/v1/canvases/{id}/stickies` open one too.
6. `HEAD` on each `GET` route under `/api` returns `404 not-found`.
7. `docs/agent-api.md` omits `GET /health`. The route sits outside `/api/v1`, and `docs/api-index.md` documents it.
8. Import adds back a sticky that an agent deleted earlier, because the canvas lacks its id. This matches the spec, but an agent may not expect it.
9. The server writes no shutdown line on SIGTERM. The log jumps from the last `canvas-stored` line to the next `migrations-applied` line.
10. The log scan found no secret. The final log held 279 lines with 0 `esa_` strings, 0 JWTs, and 0 `token=` strings. It also held 0 copies of the hex, base64, or base64url hash.
11. Another Vitest run from `/tmp/ravintio-clean-clone-vFIGeh` shared the machine during the checks. The timings above include that load.
