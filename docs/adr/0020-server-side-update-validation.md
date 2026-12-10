---
title: "ADR 0020: Server-side update validation"
summary: "The sync server checks every Yjs update against the ADR-0003 schema before it applies. A shadow document per loaded canvas takes each candidate update first. A refusal closes the document with invalid-update, and the REST path runs the same check."
status: "accepted"
component: "sync-server"
version: "0.7.0"
---
# ADR-0020 - Server-side update validation

**Feature:** 0000007-agent-api
**Component:** sync-server, board-model, canvas-web
**Decided by:** agent
**Date:** 2026-12-10T02:42:00Z

## Context

The sync server stores any Yjs update without a schema check. Only clients run `assertValidFields` from board-model. A modified client or an agent can write a sticky with 600 characters of text, an unknown kind, or an extra root. Agents add writers that skip the browser checks. Backlog entry 0000013 asks for a server check, and this row pulls it in.

The P0 spike found these facts in Hocuspocus 4.10:

- The `beforeSync` hook runs before the server applies a SyncStep2 or Update message.
- If the hook throws an object, the update never applies.
- The hook refused all 9 forged updates and left the live document unchanged.
- A direct connection skips `onAuthenticate` and `beforeSync`. It wrote a bad sticky unchecked.

The spike measured the cost per update at 2,000 stickies (487 KB, 200 updates):

| Method | p50 | p95 |
|--------|-----|-----|
| Clone per update, full scan | 30.0 ms | 43.7 ms |
| Clone per update, changed keys only | 25.3 ms | 37.1 ms |
| Shadow document, changed keys only | 0.049 ms | 0.102 ms |

The spike also found four quirks that shape the design:

- Q1: a root that first appears through `applyUpdate` gets a generic type.
- Q2: a hook that throws `null` or a string leaves the connection stuck.
- Q4: every refusal writes a `console.error`, even with `quiet: true`.
- Q5: the check refuses a sticky written one field per transaction.

## Decision

- board-model exports a check for one changed sticky against the ADR-0003 schema. The rules for a changed key:
  - The root holds only the `stickies` map.
  - Each value is a `Y.Map` whose `id` equals its key, and the key is a UUID.
  - A present `kind` is one of the eight sticky kinds. A sticky with no `kind` passes and reads as `domain-event` (ADR-0007).
  - `text` is a string of at most 500 characters.
  - `x` and `y` are finite numbers.
  - `createdAt` is a finite number of 0 or more.
  - The map holds no field other than `id`, `kind`, `text`, `x`, `y`, and `createdAt`. P3 added this rule after security finding S-005.
  - A deleted sticky passes.
- The sync server keeps a shadow Yjs document for each loaded canvas. It builds the shadow from the stored state when the canvas loads. It drops the shadow when the canvas unloads.
- The shadow calls `getMap("stickies")` before it applies any update (Q1).
- The `beforeSync` hook applies each candidate update to the shadow first. It then checks only the keys that the update changed.
- An update that waits on a missing earlier change fails at once. The shadow cannot check it, and a well-behaved client never sends one. P3 added this rule after security findings S-001 and S-002.
- The check reads only changed keys. Old stored data that the check would refuse stays readable until a writer changes it.
- On a pass, Hocuspocus applies the update to the live document. The shadow now matches it.
- On a refusal, the hook throws an object, never `null` or a string (Q2). The server closes the document for that connection with the reason `invalid-update`. It rebuilds the shadow from the live document, in about 25 ms.
- The server leaves the socket open. A socket close starts a reconnect loop that resends the bad state.
- canvas-web treats `invalid-update` as final. It stops the provider for that canvas and tells the user to reload.
- The server logs one line per refusal, with the canvas id, the actor, and the reason. Hocuspocus also writes its own `console.error` (Q4). The risk register tracks the log volume.
- The REST write path runs the same check before it commits a change through its direct connection. A refusal returns 400 `invalid-sticky`, or `invalid-canvas-file` for an import.
- `addSticky` writes the whole sticky map in one transaction (Q5). The agent API reference states the rule.
- This ADR closes backlog entry 0000013.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Shadow document, changed keys only (chosen) | 0.049 ms p50 and 0.102 ms p95 per update. Refuses before the live document changes. | Doubles memory per loaded canvas. A refusal costs a 25 ms rebuild. | Fast enough for 20 writers per canvas |
| Clone the live document per update | No extra state to keep in step | 30 ms p50 at 2,000 stickies. It blocks the event loop on every edit. | Too slow for the 200 ms p95 latency target under load |
| Full scan of every sticky per update | Catches bad old data too | Cost grows with canvas size. Refuses edits to canvases that already hold bad data. | Slow, and it blocks good writers on old data |
| Check only when the store saves | No change to the sync path | Bad data reaches every connected client before the check | Fails US-004 |
| No server check | No cost | Any writer stores bad data | Fails US-004 and leaves backlog 0000013 open |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model | Adds the check for one changed sticky |
| sync-server | Adds the shadow document, the `beforeSync` check, the refusal log, and the check in the REST path |
| canvas-web | Treats the `invalid-update` close as final and shows a reload message |

## Consequences

**Positive:**
- Every stored sticky meets the schema, whoever wrote it.
- The check adds under 0.1 ms to most updates, well inside the 5 ms p95 budget.
- The browser, Node clients, and the REST API share one schema check.

**Negative:**
- Memory doubles per loaded canvas. A 2,000-sticky canvas holds about 500 KB more.
- A client that writes a sticky one field per transaction gets refused.
- A refused client must reload to edit again.

**Risks:**
- A forged client fills the log through repeated refusals (Q4). The server writes one line per refusal, and the risk register tracks it.
- The shadow drifts from the live document after a bug. The rebuild on each refusal and on each load limits the drift.
- A future Hocuspocus release changes the `beforeSync` contract. The integration tests with forged updates catch it.

## Related ADRs

- ADR-0003 - depends-on
- ADR-0007 - depends-on
- ADR-0011 - related-to
- ADR-0021 - related-to
