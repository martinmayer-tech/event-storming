---
title: "Security Report - 0000007-agent-api"
summary: "Security review of agent tokens, the sticky REST API, the event stream, the server-side update check, and the Share panel agent section."
---
# Security Report - 0000007-agent-api

**Skill:** [validate-and-accept](../../ravintio-north-star/skills/ravintio-validate-and-accept/SKILL.md)
**Feature:** 0000007-agent-api
**Version:** 0.7.0

> It is advisory. The review makes no code changes. All findings require human review before action.

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** sync-server, board-model, canvas-web, e2e
**Review Scope:** all, over `git diff origin/main` (98 files)

No critical or high finding exists. One medium finding remains open. The run accepts one more (S-004).

- Event streams have no per-caller cap and no send backpressure (S-003).
- P3 fixed three medium findings in the same phase:
  - The check passed Yjs updates whose structs wait on a missing clock (S-001). It now refuses them.
  - A refusal could drop such pending content from the shadow (S-002). The S-001 fix leaves no pending content to drop.
  - Extra sticky fields passed the check (S-005). The check now allows only the six schema fields.

A forced refusal costs a full shadow rebuild, about 13.5 ms on an 800 KB canvas (S-004). Token generation, hashing, comparison, expiry, revocation, the role checks, and CORS hold up. `pnpm audit` reports no known vulnerability.

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | injection | sync-server | The check reads only `tr.changed` (`src/sync-server/src/updateCheck.ts:120-135`). Yjs keeps structs behind a clock gap as pending, so they change nothing and pass. The live document keeps them, storage persists them, and every new client downloads them. Script `pending.mts`: five 900 KB writes to root `evil-root`, each behind a gap, drew 0 refusals. A fresh provider then held 4,500,132 pending bytes. A later gap filler is checked with the pending content, so it is refused (control run). Any editor, human or agent, can do this. | Refuse an update that leaves `store.pendingStructs` or `store.pendingDs` set on the shadow after the apply. Add a forged-case test for a gap update. | mitigated in P3. `updateCheck.ts:128-131` refuses an update that leaves pending structs or a pending delete set. Test: `src/sync-server/test/update-check.test.ts:261`. |
| S-002 | medium | injection | sync-server | A refusal rebuilds the shadow from the live document (`updateCheck.ts:111-117,134`). Pending content that passed the check but has not reached the live document yet is lost from the shadow. The live apply of pending content emits no `update` event, so the mirror never restores it (`updateCheck.ts:101-108`). A later gap filler then passes, and the live document integrates the bad sticky. Script `drift.mts` drove the hooks in that order: the live document took a 600-character text and `x` of Infinity. Against the real server, `race.mts` won 0 of 20 attempts. The check and the apply run in one microtask chain (`node_modules/@hocuspocus/server/src/MessageReceiver.ts:328-405`), so no other socket can interleave. Any hook that awaits I/O there opens the window. | Fixing S-001 closes this. Also re-check that the shadow holds no pending state after each rebuild. Keep `beforeSync` and `beforeHandleMessage` free of I/O, and note the rule in `quirks.md`. | mitigated in P3. The S-001 refusal keeps pending content out of the shadow and the live document (`updateCheck.ts:128-131`). |
| S-003 | medium | config | sync-server | A member or token opens any number of event streams (`src/sync-server/src/events.ts:411-450`). Each stream gets a full canvas snapshot (`events.ts:349`). `broadcast` sends to each socket without a `bufferedAmount` check (`events.ts:303-310`). A client that never reads grows server memory with each change. R-012 relies on the 20-token cap, which bounds tokens, not streams. | Cap streams per subject per canvas, for example at 5. Close a stream whose `bufferedAmount` passes a limit, such as 4 MiB. | not mitigated, open |
| S-004 | medium | config | sync-server | Each refusal rebuilds the shadow from the whole live document (`updateCheck.ts:111-117,134`). Script `cost.mts` measured 13.5 ms per refusal on 2,000 stickies (800 KB). Hocuspocus adds a `console.error` per refusal (`node_modules/@hocuspocus/server/src/Connection.ts:287`), and the check adds one structured line (`updateCheck.ts:160-169`). A raw editor client can rejoin the document and repeat. About 75 refusals per second fill one core. Each REST write also copies the live document into a replica (`src/sync-server/src/canvasApi.ts:235-241`). No rate limit exists (0000005 S-004). | Close the socket, not only the document, on `invalid-update`. Count refusals per subject and refuse new joins for a period after a threshold. Add the per-subject rate limit before wide agent use. | accepted (R-005), open |
| S-005 | medium | data-exposure | board-model, sync-server | `checkStickyValue` lets extra fields pass with no size, type, or count rule (`src/board-model/src/schema.ts:47-51`). An editor can add a field of up to 1 MiB per message, and any number of them. `listStickies` returns `entry.toJSON()` with every field (`src/board-model/src/index.ts:141-152`). REST list and get, the stream snapshot, and `sticky.added` send them to every agent (`events.ts:149-153`). Export drops them (`src/board-model/src/canvasJson.ts:46-55`). A `__proto__` field only resets the prototype of that one object, and `JSON.stringify` omits it. | Allow only the six known fields, or cap extra fields in number and size. Strip unknown fields in `readSticky`. Record the change in an ADR that amends ADR-0020. | mitigated in P3. `checkStickyValue` refuses any field outside the six known ones (`src/board-model/src/schema.ts:48,65-69`). ADR-0020 records the rule. Test: `src/board-model/test/schema.test.ts:76`. |
| S-006 | low | config | sync-server | An import buffers up to 5 MiB, then decodes, parses, and copies it into a replica (`canvasApi.ts:137-152,298-309`). No cap exists on concurrent imports. Ten parallel imports by one editor hold roughly 50 MiB of body plus parse cost. The body caps work (`canvasApi.ts:140-149`, `src/sync-server/src/api.ts:197-206`). | Allow one import at a time per canvas, and answer 409 or 429 to a second. | open |
| S-007 | low | data-exposure | sync-server | The stream reads `?token=` when no header is present (`events.ts:271-277`). The server never logs the URL or query (`events.ts:470-471`, `api.ts:297`). Any reverse proxy or access log in front of it would record the secret. No proxy config for the sync server exists in `deploy/`. | Keep the header as the documented path. Add a log rule that drops query strings on `/api/v1/canvases/*/events` to any deploy config. | accepted (R-014) |
| S-008 | low | auth | sync-server | A revocation does not stop a REST request already past `authenticate` (`canvasApi.ts:358-368`). That write completes after the 204. Access versions and `closeConnections` live in one process (`src/sync-server/src/index.ts:224-250`). With more than one server instance, a revocation would leave other instances' connections open until expiry. | Document the single-instance assumption. Before scaling out, broadcast revocations, for example through PostgreSQL `LISTEN`/`NOTIFY`. | open |
| S-009 | low | injection | sync-server, canvas-web | The name rule refuses only control characters (`src/sync-server/src/agentTokens.ts:90`). It accepts bidi overrides such as U+202E and zero-width characters. An owner could see a spoofed name in the token list. React renders names as text (`src/canvas-web/src/SharePanel.tsx:165,169`), so no XSS exists. | Also refuse Unicode format characters (`\p{Cf}`) in names. | open |
| S-010 | low | data-exposure | sync-server | Each stream change names its writer. A human writer appears as an OIDC subject (`events.ts:181-194`, `canvasApi.ts:366`). Agents thus learn member subjects, which the member list hides from them (`api.ts:375-377`). Subjects are opaque Keycloak ids and hold no email. | Accept, or map human subjects to a per-canvas alias in stream messages. | accepted |
| S-011 | low | data-exposure | canvas-web, sync-server | The secret stays in React state and in a text input until Done or panel close (`SharePanel.tsx:42,85,106-109,135-152`). The clipboard keeps it with no expiry. The 201 response carries no `Cache-Control: no-store` (`api.ts:286,353`). | Add `Cache-Control: no-store` to agent token responses. Clear `issued` on a timer or on blur. | open |
| S-012 | low | config | sync-server | Revoked and expired rows are never deleted (`agentTokens.ts:327-339`). The 20-token cap counts active rows only (`agentTokens.ts:289-296`). An owner who loops issue and revoke grows the table without bound. | Purge rows revoked or expired for over 30 days in a scheduled job. | open |
| S-013 | low | dependency | sync-server | `ws` 8.23.2 was published 2026-12-09 20:45 UTC, under one day before P1 chose it. It is pinned exact with a sha512 integrity (`src/sync-server/package.json`, `pnpm-lock.yaml:1480`). It has no dependencies, and pnpm blocks its build scripts (`pnpm-workspace.yaml`, `onlyBuiltDependencies`). | Set a release-age rule, such as pnpm `minimumReleaseAge`, so new versions wait 7 days. | open |
| S-014 | informational | auth | sync-server | Credentials hold up. Secrets carry 256 bits from `randomBytes` (`agentTokens.ts:88,99-101`). The table keeps only the SHA-256 hash, unique and 32 bytes (`migrations/003_agent_tokens.sql:7`). Lookup by hash ends in `timingSafeEqual` (`agentTokens.ts:133-135,350`). Every query is parameterised (`agentTokens.ts:284-347`). The secret leaves only in the 201 body (`api.ts:353`). Logs carry the token id (`agentTokens.ts:313,337`). Expiry is checked on every verify (`agentTokens.ts:351`) and scheduled on every connection (`events.ts:64-71`). | none | mitigated |
| S-015 | informational | auth | sync-server | Authorisation holds up. Token routes refuse agents with `human-only` (`api.ts:317`). Sharing routes refuse them as `not-member` (`api.ts:375-377`). A token of another canvas fails (`api.ts:79`). Viewers get 403 `read-only` on REST and import (`canvasApi.ts:360`). Yjs viewers are `readOnly` (`index.ts:354,386`), and Hocuspocus drops their updates. Streams check membership (`events.ts:401-407`). No new path claims a canvas (`api.ts:304`, `canvasApi.ts:202-210`, `events.ts:403`). Agent joins re-check the token after the version read (`index.ts:342-352`, `events.ts:393-399`). | none | mitigated |
| S-016 | informational | injection | sync-server, canvas-web | Input handling holds up. Path segments decode once, then meet strict patterns (`api.ts:128-151`, `canvasApi.ts:128-134,348-356`, `events.ts:374-379`). Unknown shapes return null and fall to 404 (`api.ts:154-161`, `canvasApi.ts:113-126`). JSON bodies cap at 4 KiB and imports at 5 MiB. The canvas file parser builds fresh objects of known fields (`canvasJson.ts:71-100,118-147`). CORS matches exact origins, and no credentials mode is set (`index.ts:141-145`, `api.ts:22-26,455-468`). No `innerHTML` exists in `src/canvas-web/src`. | none | mitigated |

## Carried findings from 0000006 and 0000005

| ID | Change in this row |
|----|--------------------|
| 0000005 S-002 legacy canvas claim | Unchanged. No new path claims a canvas (S-015). |
| 0000005 S-004 quotas and rate limits | Load rises. Agents add REST writes, imports, streams, and refusal loops (S-003, S-004, S-006). |
| 0000005 S-006 tokens in `sessionStorage`, no CSP | Impact rises. Script on the origin could also read a new agent secret while the panel shows it (S-011). |
| 0000005 S-008 viewer awareness relay | Unchanged. A viewer agent on Yjs can also set awareness state. |
| 0000006 S-005 reconnect load | Unchanged. The client stops on `invalid-update` (`src/canvas-web/src/session.ts:395-398`). |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile at HEAD | none (`pnpm audit` and `pnpm audit --prod` exit 0 with "No known vulnerabilities found") | none | none |
| `ws` | 8.23.2, exact pin, used by sync-server only | none | low | accept-risk now. Add a release-age rule (S-013). |
| `@types/ws` | 8.18.2, dev only | none | none | none |
| `@hocuspocus/server` | 4.10.0 | none | none | none. Its `console.error` per refused message feeds S-004. |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Forged update stores invalid data | Editor client or agent sends a gap update | sync-server | medium | medium | Shadow check on every SyncStep2 and Update | none. P3 fixed S-001 and S-002. |
| Leaked agent token edits a canvas | Token in a log, screenshot, or agent config | sync-server | medium | high | Hash at rest, revocation, 90-day default, one canvas, no owner routes | No per-token rate limit, query token in proxy logs (S-007) |
| Agent escalates to owner | Agent token on token or sharing routes | sync-server | low | high | `human-only` and `not-member` refusals | none |
| Viewer writes | REST, import, or Yjs with a viewer role | sync-server | low | medium | 403 `read-only`, `readOnly` connections | none |
| Server exhaustion by an editor | Many streams, refusal loops, parallel imports | sync-server | medium | medium | Body caps, 1 MiB frames, 20-token cap | No stream cap or backpressure (S-003), no rate limit (S-004, S-006) |
| Canvas bloat | Extra sticky fields or pending structs | sync-server, canvas-web | medium | medium | 1 MiB per message | none. P3 fixed S-005 and S-001. |
| Secret theft in the browser | Script on the origin, shared screen, clipboard | canvas-web | low | high | React text rendering, secret shown once | No CSP, no `no-store`, clipboard persists (S-011) |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 Token leak | Partly mitigated. Hash only (`agentTokens.ts:95-97,297-311`), shown once (`api.ts:353`), logs by id (`agentTokens.ts:313`). Revocation closes Yjs and stream connections (`api.ts:327`, `index.ts:231-250`, `events.ts:295-301`). Default 90 days (`agentTokens.ts:83`). Gaps: S-007, S-008, S-011. |
| R-002 Variable-time compare | Mitigated. Digest lookup, then `timingSafeEqual` (`agentTokens.ts:133-135,342-350`). |
| R-003 Agent on owner routes | Mitigated. `human-only` at `api.ts:317`. |
| R-004 Forged sticky breaks the schema | Mitigated. The check refuses bad stickies, roots, extra fields, and updates that wait on missing changes (`updateCheck.ts:120-131`, `schema.ts:48-117`). |
| R-005 Refusal log flood | Accepted, as the register says. Each refusal also costs a full rebuild (S-004). |
| R-006 Direct connection skips the check | Mitigated. REST writes diff a replica and check it before the apply, with no await between (`canvasApi.ts:228-256`). The stream feed never writes (`events.ts:313-330`). |
| R-007 Refused client loops | Mitigated. The page stops on `invalid-update` (`session.ts:395-398`). |
| R-008 Shadow drift | Mitigated. The mirror and the rebuild work for integrated content. The shadow holds no pending content after the S-001 fix. |
| R-009 Shadow memory | Accepted. Both copies unload together (`updateCheck.ts:175-178`). The S-001 fix keeps pending content out of both. |
| R-010 Older stored data | Accepted. The check reads only changed keys (`schema.ts:97-117`). |
| R-011 Field-per-transaction writers | Mitigated for REST. `addSticky` and import write whole maps (`src/board-model/src/index.ts:73-88`, `canvasJson.ts:159-180`). |
| R-012 Idle streams load the server | Not mitigated. The 20-token cap does not bound streams (S-003). Inbound frames cap at 1 MiB (`events.ts:281`), and only pings get a reply (`events.ts:417-430`). |
| R-013 Thrown non-object sticks a connection | Mitigated. Only `onUpgrade` and `onRequest` throw `null` (`index.ts:418-431`). Other refusals throw objects (`index.ts:314,335,351`, `updateCheck.ts:188`). |
| R-014 `?token=` in logs | Partly mitigated. The server never logs URLs (S-007). Proxy logs stay a deploy concern. |
| R-015 Second WebSocket stack | Mitigated. `ws` takes only the events path (`events.ts:43,452-455`). Hocuspocus keeps every other upgrade. |

## Recommendations

Ordered by priority:

1. Cap event streams per subject and close slow consumers by `bufferedAmount` (S-003).
2. Close the socket on `invalid-update` and add a per-subject refusal and request rate limit (S-004, S-006).
3. Add `Cache-Control: no-store` to token responses and a CSP to `nginx.conf` (S-011).
4. Set a package release-age rule, refuse `\p{Cf}` in names, and purge old token rows (S-013, S-009, S-012).

No critical or high finding is open. P3 fixed S-001, S-002, and S-005.
