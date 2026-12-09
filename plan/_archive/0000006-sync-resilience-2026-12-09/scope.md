---
title: "Scope - Offline editing, latency, and scale"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.6.0"
---
# Scope - Offline editing, latency, and scale

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0

## In Scope

- Token renewal through oidc-client-ts silent renewal before each reconnect (REQ-001, ADR-0016).
- An immediate `invalid-token` refusal of an expired token in the sync server, with no close inside the 30 s clock tolerance (REQ-001).
- Reconnect settings in canvas-web: a 5 s backoff cap, a 10 s dead-link timeout, and a reconnect on the browser `online` event (REQ-001).
- Link states on the page: **Connected**, **Reconnecting**, and **Offline** with the count of unsynced changes (REQ-001).
- A local copy of each canvas in IndexedDB through y-indexeddb 9.0.12, one database per subject and canvas (REQ-002, ADR-0017).
- Clearing of local copies on sign-out and on a `forbidden` refusal (REQ-002).
- Offline loads that allow edits only for a last known role of owner or editor (REQ-002).
- A delay proxy and a 20-client latency test in the Performance job, with an absolute 200 ms p95 gate (REQ-003, ADR-0018).
- A seeded convergence test in board-model over a fixed list of 100 seeds (REQ-004, ADR-0018).
- An offline integration test in sync-server and offline browser tests in e2e.
- Docs for the Yjs merge rules in board-model.

## Out of Scope

- Sign-in while the identity provider is unreachable. A page needs a signed-in session before it reads a local copy.
- A service worker that serves the app with no network.
- Conflict choices shown to the user. The Yjs merge rules stay, and the docs state them.
- Encryption of local copies at rest. Sign-out clears them on a shared device.
- Latency of the browser render path. The existing frame-time gate covers rendering.
- A schema change or a migration. Canvas documents in PostgreSQL keep their shape.

## Deferred

- Server-side validation of each Yjs update (backlog 0000013). Row 0000007 takes it. Blocked: a local copy may replay an edit that the server takes without a content check until it ships.
- Eviction of stale local copies by age or size. Blocked: copies of canvases the subject no longer opens stay in IndexedDB until sign-out.
