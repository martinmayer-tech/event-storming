---
title: "Risk Register - Sync resilience"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.6.0"
---
# Risk Register - Sync resilience

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Owner unit | Status |
|----|----------|------------|------------|--------|-----------|------------|--------|
| R-001 | technical | A token that expires during an outage stops offline edits from syncing. The server accepts it within the 30 s clock tolerance, closes it with `token-expired`, and the page asks for a reload that loses the edits. | high | high | The server refuses an expired token at once with `invalid-token`. canvas-web renews a token with less than 30 s left before each connect. The reload prompt appears only when renewal fails. | U1, U2 | open |
| R-002 | technical | y-indexeddb has had no release since 2023-11, and a Yjs change could break it | medium | low | `localStore.ts` wraps it behind a small boundary. The browser test proves a reload. An `idb-keyval` snapshot store is the fallback. | U3 | open |
| R-003 | security | A local copy on a shared device lets the next user of the browser profile read canvas content | medium | medium | The database name holds the subject. Sign-out and a `forbidden` refusal clear the copy. Docs tell shared devices to sign out. Encryption at rest is out of scope. | U3, U8 | open |
| R-004 | operational | A slow CI runner pushes the 20-client p95 near the 200 ms gate and fails good builds | low | medium | The spike measured 107.6 ms in turn mode and 120.0 ms in burst mode. That leaves 80 ms of headroom. The report prints every sample count and percentile. | U5 | open |
| R-005 | technical | A half-open link goes unnoticed, so the page shows Connected while edits stay unsynced | medium | medium | A 10 s dead-link timeout replaces the 30 s default. The browser `online` event starts a reconnect at once. | U2 | open |
| R-006 | technical | Two users change the same field offline and one change vanishes, which surprises them | medium | low | The same field resolves by Yjs client id, not by time. A delete wins over a concurrent edit or move. Docs state each rule. | U8 | accepted |
| R-007 | operational | Timing in the offline integration and browser tests makes them flaky | medium | medium | Tests wait on sync events with a 10 s bound, never on fixed sleeps. The link cut runs through a test relay or the Playwright WebSocket route. | U6, U7 | open |
| R-008 | technical | IndexedDB is not available, as in some private browsing modes, and the local store throws | low | medium | `localStore.ts` catches the failure and the page runs without a local copy. A unit test covers it. | U3 | open |
| R-009 | security | A member removed during an outage keeps local edits that never sync, and the page shows them as unsynced for good | medium | low | The server refuses the member with `forbidden`. The page clears the local copy and shows the refusal. The design drops those edits. | U2, U3 | accepted |
| R-010 | operational | Stale local copies build up in IndexedDB for canvases a user no longer opens | medium | low | Sign-out clears every copy for the subject. Eviction of stale copies is deferred. | U3 | accepted |
| R-011 | technical | The 20-client test proves the Node path only, not the browser render path | high | low | The frame-time gate already covers rendering. Browser render-path latency is out of scope. | U5 | accepted |
| R-012 | security | A modified client edits a local copy whose last known role was viewer and pushes the edits | low | low | The page gates edits on the last known role. The server still enforces every role and drops viewer updates. | U3 | open |
| R-013 | technical | Silent renewal fails after the link returns, because the identity provider is still down | medium | medium | The page keeps the canvas and the local copy, retries on the next connect, and shows the reload prompt only then | U2 | open |
| R-014 | technical | The 100 convergence seeds slow the Vitest job | low | low | The spike ran one seed in about 0.6 s. The gate allows 120 s in total. | U4 | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | y-indexeddb 9.0.12 keeps working with Yjs 13.6 | Swap `localStore.ts` for an `idb-keyval` snapshot store | open |
| A-002 | A shared device signs out between users | The next user of the browser profile could read a local copy | open |
| A-003 | Keycloak 26.4 silent renewal works from canvas-web after the link returns | The page falls back to a full sign-in redirect, and the local copy keeps the edits | open |
| A-004 | Users sign out often enough that stale local copies stay few | Copies build up in IndexedDB until sign-out | open |
