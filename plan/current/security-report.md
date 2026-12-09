---
title: "Security Report - 0000006-sync-resilience"
summary: "Security review of strict token expiry, renewal before reconnect, the IndexedDB canvas copy, offline role gating, and the e2e delay proxy."
---
# Security Report - 0000006-sync-resilience

**Skill:** [validate-and-accept](../../ravintio-north-star/skills/ravintio-validate-and-accept/SKILL.md)
**Feature:** 0000006-sync-resilience
**Version:** 0.6.0

> It is advisory. The review makes no code changes. All findings require human review before action.

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** sync-server, canvas-web, e2e, CI workflow
**Review Scope:** all, over `git diff origin/main...HEAD`

No critical or high finding exists. The agent rated each doubtful case upward. One medium finding remains. The IndexedDB copy holds canvas content in clear text for anyone with the browser profile (S-001). R-003 accepts it. A scratch script confirmed one low gap. A first sync that lands during sign-out wrote a new copy after the clear (S-002). The agent fixed it in P3. Other low findings cover the clearing fallback, stale copies after role loss, reconnect load, and key set outages. Token expiry, renewal, offline role gating, database naming, and the delay proxy hold up.

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | data-exposure | canvas-web | Each copy holds the full Yjs state and the last role in clear text (`src/canvas-web/src/localStore.ts:103-111`). Anyone with the OS account or browser profile can read it through dev tools or the profile folder. Any script on the origin can read every copy, for every subject. y-indexeddb keeps raw updates until it trims at 500 (`PREFERRED_TRIM_SIZE`). Deleted sticky text can persist until then. Copies stay when a tab closes without sign-out (A-002). Other OS accounts cannot read the profile. | Accept for this row. Tell users of shared devices to sign out. Before a release to shared kiosks, add an expiry for copies or encrypt them with a key held in memory. | accepted (R-003) |
| S-002 | low | data-exposure | canvas-web | Sign-out closes the store and clears copies but leaves the session live (`src/canvas-web/src/main.tsx:59-63`). With no copy yet, a first sync after the clear calls `createLocalCopy` (`src/canvas-web/src/session.ts:385-388`). It writes a fresh copy before the page leaves. A scratch script reproduced it: the list was empty after the clear and held `es-canvas:alice:canvas-a` after the sync. The window lasts until the redirect, up to 2 s per blocked delete. | Call `session.destroy()` before `store.close()` in `signOut`, or set a flag that `onSynced` checks. Add a unit test for this order. | mitigated: `signOutInOrder` stops the session first (`src/canvas-web/src/localStore.ts`, `main.tsx`), and a unit test in `test/local-store.test.ts` pins the order |
| S-003 | low | data-exposure | canvas-web | Without `indexedDB.databases()`, sign-out deletes only the open canvas copy (`localStore.ts:253-256`). The warning goes to the console only. Copies of other canvases stay in older browsers without the list call. | Keep an index of copy names, for example in `localStorage`, and delete from it when the list call is missing. | open |
| S-004 | low | auth | canvas-web | A `forbidden` refusal clears only the open canvas copy (`session.ts:275-279`). Copies of other canvases the subject lost stay until reopened online or sign-out. Offline, such a copy opens with its last role and shows stale content (`session.ts:43-48,181`). A demoted editor keeps unsynced edits the server drops. The subject saw this content while a member. The server still refuses every write (`src/sync-server/src/index.ts:253-262,265`). | Accept. Add eviction of copies not opened for a set period (A-004). | accepted (R-009, R-010) |
| S-005 | low | config | canvas-web, sync-server | The reconnect cap drops from the 30 s default to 5 s with unlimited attempts (`session.ts:14,355`). Each attempt costs a token check, a role query, and a log line on the server (`index.ts:228-262`). A server restart with N clients then brings about N/5 attempts per second, with jitter. A token near expiry adds one renewal per attempt. The 3-refusal cap bounds the `invalid-token` loop to four tokens per episode (`session.ts:20,340-347`). The server has no rate limit (0000005 S-004). | Add a per-address connection rate limit on the sync server before wide use. Consider a 10 s cap once the 10 s dead-link timeout has proved itself. | open |
| S-006 | low | auth | sync-server, canvas-web | The verifier turns every `jwtVerify` failure into `InvalidTokenError` (`src/sync-server/src/auth.ts:83-87`). A key set fetch failure therefore answers `invalid-token`, and the `auth-error` log in `index.ts:237-239` never fires for it. The client now spends three renewals against the identity provider and then asks for a reload (`session.ts:340-347`). The local copy keeps the edits. | Map key set fetch failures and timeouts to a retryable reason. Log `auth-error` for them. Let the client retry with backoff instead of counting them as refusals. | open |
| S-007 | informational | auth | sync-server | The verifier refuses a token at or past `exp` with no tolerance (`auth.ts:73,93`). jose keeps 30 s tolerance for `nbf` and `iat` only in effect (`auth.ts:79`). The `now` option is a test seam that `src/sync-server/src/main.ts` never sets. Tests cover expiry 1 s ago, at `exp`, and `nbf` skew (`src/sync-server/test/auth.test.ts:65,73,81`). | none | mitigated |
| S-008 | informational | auth | canvas-web | `getAccessToken` renews a token with under 30 s left (`src/canvas-web/src/auth.ts:9,114-117`). Concurrent callers share one renewal (`auth.ts:94,100-102`). The retry count resets only on success (`session.ts:372`). `automaticSilentRenew` can run a second refresh grant at the same time (`src/canvas-web/src/oidcClient.ts:29`). That is safe while the realm leaves `revokeRefreshToken` off (`deploy/keycloak/eventstorming-realm.json`). | If refresh token rotation is turned on, route every renewal through one shared promise. | mitigated |
| S-009 | informational | auth | canvas-web | The sharing API reads `currentAccessToken` and never renews (`main.tsx:68`, `auth.ts:119`). After an outage it can send an expired token. The server answers 401, so this affects availability only. `onUserLoaded` updates the token after each renewal (`auth.ts:95-97`). | Use `getAccessToken` in `shareApi` with an async header builder. | accepted |
| S-010 | informational | data-exposure | sync-server, canvas-web, e2e | No log holds a token. The server logs the reason only (`index.ts:241`). Store warnings are fixed text with no subject (`localStore.ts:169,182,195,254`). The provider passes the `RenewalError` text, which holds no token, as a refusal reason. The page keeps only known reasons (`session.ts:37-40`). The scale report holds counts and percentiles only (`src/e2e/perf/ci.perf.ts:124-127`). | none | mitigated |
| S-011 | informational | auth | canvas-web | `subjectFromToken` decodes `sub` without a signature check (`localStore.ts:72-88`, `main.tsx:50`). The token comes from the app's own store after the code flow with PKCE. The subject only names the local database and grants nothing. The server verifies every token itself. Forging it needs script on the origin, which reads every copy anyway (S-001). | none | accepted |
| S-012 | informational | auth | canvas-web, sync-server | The last known role gates the page only (`session.ts:43-48`). `asRole` accepts only the three known roles, and anything else stays read-only (`localStore.ts:114-116`). A tampered role or a modified client still meets the server. A viewer connection is `readOnly` and Hocuspocus drops its updates (`index.ts:265`). A removed member gets `forbidden` (`index.ts:253-262`). | none | mitigated |
| S-013 | informational | injection | canvas-web | The database name encodes the subject with `encodeURIComponent` (`localStore.ts:68`). The canvas id must match `^[a-z0-9-]{1,64}$` first (`main.tsx:12,18`). Neither can add a `:` to spoof another name. Sign-out deletes only names with the `es-canvas:` prefix (`localStore.ts:257`). Local content renders as React or PixiJS text, and no `innerHTML` exists in `src/canvas-web/src`. A tampered copy changes only its own view, or pushes edits any editor could make. | none | mitigated |
| S-014 | informational | config | e2e | The delay proxy listens on `127.0.0.1` and targets loopback by default (`src/e2e/perf/delayProxy.ts:66,88`). Only `src/e2e/perf/scaleLatency.ts:4` imports it. The e2e package is private (`src/e2e/package.json:4`). No Dockerfile copies `src/e2e` (`src/canvas-web/Dockerfile:6-10`). The CI change only names the step (`.github/workflows/ci.yml:95-96`). The canvas-web dev dependency on sync-server serves tests only (`src/canvas-web/package.json:24`). | none | mitigated |
| S-015 | informational | config | canvas-web, sync-server | Each connected client sets an awareness `heartbeat` every 4 s (`session.ts:18,255-261`). At 20 clients that is 5 updates per second in and about 100 frames per second out per canvas. Each frame is about 100 bytes, so the load is small. Viewers send it too. | When fixing 0000005 S-008, keep an echo to the sender. Otherwise viewers go quiet and reconnect every 10 s. | accepted |
| S-016 | informational | config | canvas-web | Private mode and open failures degrade to no copy. Access to `indexedDB` sits in a try block (`localStore.ts:90-97`). A null factory returns no store (`localStore.ts:155-157`). A throwing open, a failed open, or a load over 3 s returns null (`localStore.ts:166-185`). Tests cover each case (`src/canvas-web/test/local-store.test.ts:287-345`). | none | mitigated |

## Carried findings from 0000005

| ID | Change in this row |
|----|--------------------|
| S-002 legacy canvas claim | Unchanged. |
| S-003 test identity settings | Unchanged. The scale gate signs in as the test user `alice` (`src/e2e/perf/ci.perf.ts:121`). |
| S-004 quotas and rate limits | Load rises. The 5 s reconnect cap and renewal retries add attempts (S-005). |
| S-006 tokens in `sessionStorage`, no CSP | Impact rises. Script on the origin can now also read every local canvas copy (S-001). A CSP matters more. |
| S-008 viewer awareness relay | The fix must now keep the heartbeat echo (S-015). |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile at HEAD | none (`pnpm audit --prod` and `pnpm audit` exit 0 with "No known vulnerabilities found") | none | none |
| `y-indexeddb` | 9.0.12, pinned exact (`src/canvas-web/package.json:20`) | none | low | accept-risk. MIT licence. Last release 2023-11. `localStore.ts:7` is its only import, so an `idb-keyval` store can replace it (R-002). |
| `lib0` | 0.2.120 (range `^0.2.74` from y-indexeddb) | none | none | none. It closes a database on `versionchange`, so a delete from another tab proceeds. |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Next user reads a canvas | Shared browser profile after a tab closes without sign-out | canvas-web | medium | medium | Clear on sign-out and `forbidden` | Clear text at rest, no expiry (S-001), missing list call (S-003) |
| Script reads local copies | Script injection on the canvas origin | canvas-web | low | high | React text rendering | No CSP (0000005 S-006) |
| Removed member edits offline | Stale copy with an editor role | canvas-web, sync-server | medium | low | Server answers `forbidden`, and the page clears the copy | Other lost canvases keep their copies (S-004) |
| Viewer writes through a tampered role | Edited IndexedDB `role` key or a modified client | sync-server | low | low | `readOnly` connections, Hocuspocus drops updates | none |
| Expired token reopens a canvas | Replay of an old token after an outage | sync-server | low | high | Strict `exp` check | none |
| Reconnect storm | Server restart or key set outage with many clients | sync-server, Keycloak | medium | medium | Jitter, 3-refusal cap | No server rate limit (S-005), key set outage counts as a refusal (S-006) |
| Test proxy reaches production | Delay proxy shipped in an image | e2e | low | medium | Loopback bind, private package, not in images | none |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 Expired token blocks offline sync | Mitigated. The server refuses at `exp` (`src/sync-server/src/auth.ts:93`). The client renews under 30 s (`src/canvas-web/src/auth.ts:114`) and after a refusal (`session.ts:340-345`). `test/offline.test.ts:259,314` cover both. |
| R-002 y-indexeddb goes stale | Partly mitigated. `localStore.ts:7` is the only import, behind `PersistenceLike` (`localStore.ts:23-30`). The version is exact. The `idb-keyval` fallback is not built. |
| R-003 Shared device reads a copy | Partly mitigated. Names hold the subject (`localStore.ts:67-69`). Sign-out clears all copies (`main.tsx:59-63`, `localStore.ts:239-259`). `forbidden` clears one (`session.ts:275-279`). Gaps: S-001, S-003. S-002 is fixed. |
| R-004 Slow CI fails the gate | Not a security risk. The gate prints every sample count (`src/e2e/perf/ci.perf.ts:117-129`). |
| R-005 Half-open link | Mitigated. The dead-link timeout is 10 s and the heartbeat 4 s (`session.ts:16,18,255-261`). The `online` event reconnects at once (`session.ts:301-308`). |
| R-006 Same-field conflict | Accepted. No security effect. |
| R-007 Flaky timing tests | Not a security risk. |
| R-008 No IndexedDB | Mitigated. `localStore.ts:90-97,155-157,166-185` fall back to no copy. Tests cover it (S-016). |
| R-009 Removed member's edits | Mitigated for the open canvas. The server refuses (`index.ts:253-262`) and the page clears (`session.ts:275-279`). Other canvases keep copies (S-004). |
| R-010 Stale copies build up | Accepted. Sign-out clears them. No eviction exists (S-004). |
| R-011 Node path only | Accepted. No security effect. |
| R-012 Modified client edits as viewer | Mitigated. The role gates the page only (`session.ts:43-48`). The server sets `readOnly` (`index.ts:265`) and drops viewer updates. |
| R-013 Renewal fails after the link returns | Partly mitigated. An offline failure keeps the canvas and retries (`session.ts:330-333`). An online failure asks for a reload at once (`session.ts:335-336`). The copy keeps the edits, since only `forbidden` clears it. A key set outage also ends there (S-006). |
| R-014 Seeds slow Vitest | Not a security risk. |

## Recommendations

Ordered by priority:

1. Done in P3: sign-out destroys the session before it clears copies, and a unit test pins that order (S-002).
2. Add a CSP in `nginx.conf`, since script on the origin now reads every local copy (0000005 S-006, S-001).
3. Keep an index of copy names for browsers without `indexedDB.databases()` (S-003).
4. Treat key set fetch failures as retryable, not as `invalid-token` (S-006).
5. Add a per-address connection rate limit on the sync server (S-005, 0000005 S-004).
6. Evict copies not opened for a set period, and consider encryption at rest for shared devices (S-001, S-004).

No critical or high finding is open.
