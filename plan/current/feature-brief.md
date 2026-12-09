---
title: "Feature Brief - Offline editing, latency, and scale"
summary: "Clients keep editing through an outage, keep unsynced edits across a reload, and sync fast enough for 20 collaborators."
status: "approved"
version: "0.6.0"
---
# Feature Brief - Offline editing, latency, and scale

**Feature ID:** 0000006-sync-resilience

## Business Goal

A workshop must not lose work when a network link drops. Today a token that expires during an outage stops the client's edits from reaching the server. A reload then discards them. No test proves the north star's latency, scale, or convergence targets. This row closes those gaps.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Edit through an outage | As a facilitator, I keep editing while my link is down, and my edits merge when it returns, so that a network drop costs no work | must-have | 1 |
| Keep edits across a reload | As a facilitator, my unsynced edits survive a reload or a closed tab, so that I lose nothing before the next sync | must-have | 1 |
| Latency at scale | As a facilitator in a workshop of 20, I see each change within 200 ms at the 95th percentile, so that the room works as one | must-have | 1 |
| Proof of convergence | As a maintainer, I run a seeded test that reorders, drops, and duplicates updates, so that I know every copy converges | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All four | Every test passes, and an end-to-end test edits through a cut link and a reload |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| canvas-web | microfrontend | existing | Renews the token on reconnect, keeps a local copy, shows the link state, and reconnects fast |
| sync-server | microservice | existing | Refuses an expired token at once with `invalid-token` |
| board-model | library | existing | Hosts the seeded convergence test |
| e2e | test suite | existing | Runs the 20-client latency test and the offline browser tests |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| Canvas documents (PostgreSQL) | sync-server | canvas-web through the sync protocol |
| Local canvas copies (browser IndexedDB) | canvas-web | none |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | WebSocket with a bearer token | Hocuspocus `token`, checked in `onAuthenticate` |
| canvas-web | Keycloak | OpenID Connect silent renewal | Public client `canvas-web` |
| canvas-web | browser IndexedDB | y-indexeddb | One database per subject and canvas |

## Stack

| Concern | Decision |
|---------|----------|
| Language | TypeScript |
| Frontend | React 19 with Vite, PixiJS 8, oidc-client-ts 3.5.0, y-indexeddb 9.0.12 |
| Sync | Yjs 13.6, Hocuspocus 4.10 |
| Testing | Vitest, Playwright |
| CI | GitHub Actions |
| Build target | docker |

## Scope Boundaries

### In Scope
- Token renewal before each reconnect, and an immediate `invalid-token` refusal of an expired token.
- Faster reconnects: a 5 s backoff cap, a 10 s dead-link timeout, and a reconnect on the browser `online` event.
- A local copy of each canvas in IndexedDB, cleared on sign-out and on a `forbidden` refusal.
- Link states on the page: connected, reconnecting, and offline with the count of unsynced changes.
- A 20-client latency test with 50 ms of delay on each hop.
- A seeded convergence test, an offline integration test, and offline browser tests.
- Docs for the merge rules.

### Out of Scope
- Signing in while the identity provider is unreachable.
- A service worker that serves the app offline.
- Conflict choices shown to the user. Yjs merge rules stay.

### Deferred
- Server-side validation of each Yjs update (backlog 0000013). Row 0000007 takes it.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Latency | p95 below 200 ms for 20 clients with 50 ms on each hop | Node latency test in CI |
| Convergence | 0 lost or duplicated stickies across 100 seeds | Seeded convergence test |
| Reconnect | Edits reach the server within 10 s after the link returns | Integration and browser tests |
| Offline durability | 0 unsynced edits lost across a reload | Browser test |

## Constraints and Assumptions

### Constraints
- The north star fixes the latency target and the 50 ms delay per hop.
- Tests never call a real identity provider.

### Assumptions
- y-indexeddb 9.0.12 keeps working with Yjs 13.6. A module boundary lets the agent swap it for an `idb-keyval` store.

## Scenario Paths

**Happy path:**

> Alice and Bob edit one canvas. Alice's link drops. She keeps editing, and her edits reach Bob when the link returns.

**First-run path:**

> A first visit stores the canvas locally after the first sync. No local copy exists before that.

**Error / sad path:**

> A token expires during an outage. The client renews it on reconnect, and the edits sync. A `forbidden` refusal clears the local copy.

**Cross-session continuity:**

> Unsynced edits survive a reload and sync on the next connection. Sign-out clears every local copy.

## Acceptance Criteria

- [ ] Edits made while the link is down reach other clients after it returns, even when the token expired meanwhile.
- [ ] Unsynced edits survive a reload.
- [ ] p95 latency stays below 200 ms for 20 clients with 50 ms on each hop.
- [ ] A seeded test proves convergence under reordering, drops, duplicates, and reconnect.
