---
title: "ADR 0017: Local canvas copy in IndexedDB"
summary: "canvas-web keeps a local copy of each canvas in IndexedDB through y-indexeddb 9.0.12, one database per subject and canvas. Sign-out and a forbidden refusal clear it. Offline edits from a local copy need a last known owner or editor role."
status: "proposed"
component: "canvas-web"
version: "0.6.0"
---
# ADR-0017 - Local canvas copy in IndexedDB

**Feature:** 0000006-sync-resilience
**Component:** canvas-web
**Decided by:** agent
**Date:** 2026-12-09T22:00:00Z

## Context

canvas-web holds each canvas in an in-memory Yjs document. A reload or a closed tab discards edits that never reached the server. A page that loads while the server is unreachable shows nothing and stays read-only.

The P0 spike tested `y-indexeddb` 9.0.12 with Yjs 13.6.33. It installed cleanly. In Chromium it restored added, edited, and deleted stickies after a reload.

Registry check on 2026-12-09:

| Package | Latest | Licence | Last release | Runtime size | Dependencies |
|---------|--------|---------|--------------|--------------|--------------|
| `y-indexeddb` | 9.0.12 | MIT | 2023-11-02 | 5.5 KB source, 5.9 KB CommonJS build | `lib0` ^0.2.74, peer `yjs` ^13.0.0 |
| `idb-keyval` | 6.3.0 | Apache-2.0 | 2026-07 | 56 KB unpacked | none |

`lib0` 0.2.120 already sits in `pnpm-lock.yaml` through Yjs, so `y-indexeddb` adds no new transitive package. Its 1.1 MB unpacked size is mostly a bundled test file and source maps. The Yjs author maintains it.

The canvas document already holds every sticky (ADR-0003). The sync server owns the canonical copy (ADR-0011). The server checks role on every connection (ADR-0014).

## Decision

- canvas-web adds `y-indexeddb` 9.0.12, pinned exactly. It is the only new runtime dependency.
- `src/canvas-web/src/localStore.ts` wraps it. No other module imports `y-indexeddb`.
- The database name is `es-canvas:{subject}:{canvasId}`. The subject is the token `sub` claim, passed through `encodeURIComponent`.
- `session.ts` attaches the store to the Yjs document before the provider connects. The page shows the local copy once the store reports `synced`.
- The store keeps the last known role in its `custom` object store, beside the copy. `session.ts` writes it after each successful authentication. The server scope says only read-write or read-only, so the stored role reads `editor` or `viewer`. A stored `owner` still allows edits.
- A page that loads while the server is unreachable shows the local copy. It allows edits only when the last known role was `owner` or `editor`. Otherwise the page stays read-only.
- An offline load needs a stored access token that is still valid. With an expired token, sign-in redirects to the identity provider, which is out of reach offline. Sign-in while the identity provider is unreachable stays out of scope.
- The server still checks the role on reconnect. A refused update never reaches other clients.
- Sign-out deletes every database whose name starts with `es-canvas:`, then redirects to the identity provider.
- A `forbidden` refusal deletes the database for that subject and canvas.
- `localStore.ts` lists databases with `indexedDB.databases()`.
- No eviction runs. A copy stays until sign-out or a `forbidden` refusal. This row defers eviction of stale copies.
- Encryption at rest lies out of scope for this row.
- Unit tests for `localStore.ts` stub the `y-indexeddb` provider. A Playwright test covers the real store in Chromium.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `y-indexeddb` 9.0.12 (chosen) | Stores each update incrementally, compacts after 500, and restores into the live document. The spike proved it. | No release since 2023-11 | A small module boundary limits the cost of a swap |
| `idb-keyval` 6.3.0 snapshot store | Maintained, no dependencies | Writes the whole document state on each debounce, and the agent must write the load and compaction code | More code for the same result. It stays the fallback. |
| `localStorage` snapshot | No dependency | 5 MB limit per origin, synchronous writes block the render thread, and strings only | A large canvas exceeds the limit |
| A service worker with the Cache API | Serves the app offline too | The brief puts a service worker out of scope | Out of scope |
| No local copy | No new code | A reload loses unsynced edits | Fails US-002 |
| One database per canvas, shared by subjects | Fewer databases | A second user of the browser profile reads the first user's copy and role | Weaker isolation between subjects |

## Affected Components

| Component | Impact |
|-----------|--------|
| canvas-web | Adds `localStore.ts`, the `y-indexeddb` dependency, the role gate, and the clearing rules. `session.ts` and `main.tsx` wire it in. |
| e2e | Browser tests reload with unsynced edits and load the page with the server down |
| sync-server | None. It stays the owner of canonical canvas documents and checks every role. |

## Consequences

**Positive:**
- Unsynced edits survive a reload, a closed tab, and a sign-in redirect.
- A page opens a known canvas while the server is unreachable.
- A swap to `idb-keyval` touches one module.

**Negative:**
- Canvas content stays at rest in the browser profile until sign-out. The store does not encrypt it.
- The bundle grows by `y-indexeddb` and the parts of `lib0` it pulls in.
- Copies of canvases the user no longer opens stay until sign-out.

**Risks:**
- A shared device user skips sign-out, and the next user of the profile reads the copy. The design assumes sign-out between users. Each database holds one subject only.
- A future Yjs release breaks `y-indexeddb`. The `localStore.ts` boundary and the browser test catch it.
- A user whose role dropped to viewer edits offline. The server refuses the updates on reconnect, and the local copy diverges until a `forbidden` refusal or sign-out clears it.
- `indexedDB.databases()` is missing in an old browser. Sign-out then cannot list copies. The page logs the failure and clears the current canvas only.

## Related ADRs

- ADR-0003 - depends-on
- ADR-0011 - related-to
- ADR-0014 - depends-on
- ADR-0016 - related-to
