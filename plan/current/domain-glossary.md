---
title: "Domain Glossary - Sync resilience"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.6.0"
---
# Domain Glossary - Sync resilience

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Outage | A span of time in which a client has no working link to the sync server, while the page stays open | offline period, cut | canvas-web, sync-server, e2e |
| Link state | What the page shows about its link to the sync server: connected, reconnecting, or offline | connection status | canvas-web |
| Connected | The link state while the provider holds an open, synced WebSocket. The label reads exactly `Connected`. | online | canvas-web, e2e |
| Reconnecting | The link state while the provider retries after a lost link, with backoff capped at 5 s | retrying | canvas-web |
| Offline | The link state while the browser reports no network or the dead-link timeout has passed | disconnected | canvas-web |
| Unsynced change | One local Yjs transaction since the server last acknowledged a sync. The page shows their count for transactions made since it loaded. | pending change | canvas-web |
| Dead-link timeout | The 10 s without a message after which the provider treats a link as half-open and reconnects | message timeout | canvas-web |
| Half-open link | A WebSocket that looks open to the client but carries no messages | stale link | canvas-web |
| Token renewal | canvas-web fetches a fresh access token through oidc silent renewal when the current one has less than 30 s left, before it connects | silent renew | canvas-web |
| Local copy | The canvas document a browser keeps in IndexedDB database `es-canvas:{subject}:{canvasId}` through y-indexeddb | offline copy, local store | canvas-web |
| Last known role | The role the server last granted the subject on the canvas, stored with the local copy. It gates edits while the server is unreachable. | cached role | canvas-web |
| Delay proxy | A Node TCP relay in the e2e tests that holds each message for a set time on each hop | latency proxy | e2e |
| Hop | One leg of a message path between a client and the sync server, in one direction | leg | e2e |
| Turn mode | The latency test mode in which the 20 senders add stickies one at a time | taking turns | e2e |
| Burst mode | The latency test mode in which all 20 clients add a sticky at once | burst | e2e |
| Sample | One latency reading: the time from a sticky add until all 19 other clients see it | reading | e2e |
| Convergence | The state in which every copy of a canvas gives the same `listStickies` output after all updates arrive | eventual consistency | board-model, sync-server |
| State-vector exchange | The final step of the convergence test, in which each document sends the updates the others lack | sync step | board-model |
| Seed | The number that fixes the random operations, order, drops, and duplicates of one convergence run. A failure prints it. | random seed | board-model |
