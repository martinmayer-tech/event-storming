---
title: "Data Contract: Canvas Web"
summary: "The local canvas copies in browser IndexedDB and the tutorial progress in localStorage."
status: "active"
version: "0.10.2"
---
# Data Contract - Canvas Web

**Component:** canvas-web
**Feature:** 0000027-tutorial-eventstorming
**Owner:** canvas-web
**Schema Version:** 0.8.0

> canvas-web owns the local copies in the browser. `sync-server` owns the canonical canvas documents in PostgreSQL. The document schema stays in `src/sync-server/docs/data-contract.md`.

## Tables

canvas-web keeps one IndexedDB database per subject and canvas (ADR-0017). `y-indexeddb` 9.0.12 creates its two object stores.

### Database name

`es-canvas:{encodeURIComponent(subject)}:{canvasId}`

| Part | Source | Rule |
|------|--------|------|
| `es-canvas:` | `DATABASE_PREFIX` | Fixed. Sign-out deletes every database with this prefix. |
| `subject` | The `sub` claim of the access token, decoded as UTF-8 (ADR-0120) | 1 to 255 code points (ADR-0124), encoded with `encodeURIComponent` |
| `canvasId` | The URL path `/c/{canvasId}` | Matches `^[a-z0-9-]{1,64}$` |

### Object store `updates`

| Field | Type | Meaning |
|-------|------|---------|
| key | auto-increment integer | Write order |
| value | `Uint8Array` | One Yjs update of the canvas document. `y-indexeddb` merges the stored updates into one after 500 rows. |

### Object store `custom`

| Key | Value | Meaning |
|-----|-------|---------|
| `role` | `"editor"` or `"viewer"` | The last known role of the subject, from the provider scope after the last successful authentication. The page also reads `"owner"`. |

## Lifecycle

| Event | Effect |
|-------|--------|
| First server acknowledgement of a sync | The session creates the database from the current document. No copy exists before that. |
| Each local or remote change | `y-indexeddb` stores the update |
| Successful authentication | The session writes `role` |
| Page load | The page reads the copy into the document before the provider connects. It waits at most 3 s. |
| `forbidden` refusal | The session closes and deletes the database of that canvas |
| Sign-out | The page deletes every `es-canvas:` database in the browser profile |

## Invariants

- Only `src/localStore.ts` imports `y-indexeddb`.
- One database holds one subject only. One subject never reads another subject's copy.
- The copy never replaces the server check. The server checks each role again on reconnect.
- The copy holds the whole canvas document, with the `canvas` root that holds the phase and each sticky `note` (ADR-0024). The stores and the database name stay unchanged, so no migration follows.
- No eviction runs. A copy stays until sign-out or a `forbidden` refusal.
- The store does not encrypt the copy.
- Console warnings never hold canvas content or the subject.

## Migration History

| ID | Version | Description | Status | Destructive |
|----|---------|------------|--------|------------|
| M-001 | 0.6.0 | Local canvas copy in IndexedDB, with stores `updates` and `custom` | applied | no |

## Tutorial progress

canvas-web keeps one localStorage entry per subject and canvas for the tutorial (ADR-0038).

| Part | Value |
|------|-------|
| Key | `event-storming:tutorial:{subject}:{canvasId}` |
| Value | JSON `{ "version": 3, "stepId": "...", "start": { "phase", "stickies": [{ "id", "kind", "x", "y", "note" }] }, "events": [...], "heard": false }` |

- `stepId` names the current step, such as `commands` (ADR-0039).
- `note` is true when the sticky holds a technology note. The entry never holds the note.
- `events` holds each tutorial event name since the step began, at most once: `invite-sent`, `history-opened`, or `chat-sent`. A step change empties it (ADR-0044).
- `heard` holds true once a nearby browser heard the learner in voice. A step change keeps it (ADR-0043, ADR-0044).
- A version 1 or 2 entry has no `events` or `heard`. The page reads them as empty and false.
- A version 1 entry holds `step`, an index into the six steps of 0000026. The page maps it to a step id and reads a missing `note` as false.
- `start` is the canvas snapshot taken when the step began. It holds no sticky text.
- A value that fails the shape check loads as no progress. The page drops unknown event names and reads a non-boolean `heard` as false.
- Sign-out removes every key that starts with `event-storming:tutorial:`. **Restart** in the panel overwrites the entry.
- Without a subject or a working localStorage, progress lives in page memory only.
- The entry is the browser copy. `sync-server` owns the server record in `tutorial_progress` (ADR-0045).
- At page start the page pulls the server record and writes it over the entry. With no server record, it uploads the entry once.
- Each save writes the entry, then sends the record to the server. A failed or slow call leaves the entry in charge.
- Sign-out removes the browser entries only. The server record follows the person to another browser.
