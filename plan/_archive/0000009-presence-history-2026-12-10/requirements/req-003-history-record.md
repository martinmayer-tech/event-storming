---
title: "Requirement: REQ-003 - History record"
summary: "Migration 004 adds canvas_history, and a recorder writes one entry per sticky change with its actor, a 5 s merge, and a 10,000-entry cap."
status: "active"
version: "0.9.0"
---
# Requirement: REQ-003 - History record

**Feature:** 0000009-presence-history
**Source:** US-003
**Priority:** must-have

## User Story

As an owner, I keep every sticky add, edit, move, and delete with its actor, so that the history survives a restart.

## Functional Requirements
- Component: sync-server. It owns `canvas_history`.
- Migration `004_canvas_history.sql` runs at start, as 001 to 003 do. It adds and drops nothing else.
  - `entry_id bigserial primary key`
  - `canvas_id text not null references canvases (canvas_id) on delete cascade`
  - `at timestamptz not null default now()`
  - `actor_kind text not null`, check in (`human`, `agent`)
  - `actor_id text not null`
  - `actor_name text not null`, check length 1 to 64
  - `action text not null`, check in (`add`, `update`, `delete`)
  - `sticky_id text not null` and `sticky_kind text not null`
  - `excerpt text not null`, check length at most 80
  - index on (`canvas_id`, `entry_id desc`)
- A history store interface offers insert, merge, and a page read by canvas, `before`, and `limit`.
  - A PostgreSQL store serves production. A memory store with the same interface serves tests.
- A history entry reads `{ id, at, actor: { kind, id, name }, action, stickyId, stickyKind, excerpt }`.
  - `id` holds the decimal string of `entry_id`. `at` holds an ISO-8601 time.
- The recorder observes the sticky map of every loaded document, whether or not an event stream is open.
- The recorder names the actor with `actorOf` and the display name of REQ-001.
- It skips a transaction with no actor, such as a load or a migration.
- It writes one entry per sticky per transaction.
  - A new sticky gives `add`. A removed sticky gives `delete`. A change to text, kind, `x`, or `y` gives `update`.
  - The excerpt holds the first 80 characters of the text after the change. On delete it holds the text before it.
- Merge window: an update merges into the same actor's latest entry for that sticky when that entry is under 5 s old.
  - The merged entry keeps its id and action and takes the new `at` and excerpt.
  - Each new or merged entry goes to browsers as the `history` push of REQ-002.
- Cap: each insert deletes the canvas's rows older than its newest 10,000.
- A failed write logs the canvas id and the error code, drops the entry, and never blocks or undoes the edit.
- Test: Vitest unit tests on the memory store and the recorder with fake timers. Vitest integration tests on PostgreSQL 16 for the migration, the store, and restart.

## Acceptance Criteria
- [ ] AC-1: Each change gives one entry with its actor
  - Given a canvas with no history and a person "ada" with a Yjs connection
  - When the agent "Summariser" adds a sticky over REST, and "ada" edits, moves, and deletes it more than 5 s apart
  - Then the store holds 4 entries: `add` by the agent, then `update`, `update`, and `delete` by "ada", each with the sticky id and kind
  - And a 120-character text gives an 80-character excerpt, and the `delete` excerpt holds the text before the delete
  - And a document load and a transaction with no actor add 0 entries
- [ ] AC-2: The merge window and the cap bound the table
  - Given a person who drags one sticky with 40 updates over 3 s, after adding it
  - When the recorder handles the transactions
  - Then the store holds 1 entry with action `add`, the last `at`, and the last excerpt
  - And an update 6 s after the last one gives a second entry
  - And after 10,005 inserts on one canvas the table holds exactly the newest 10,000 rows for it
- [ ] AC-3: History survives a restart and a failed write
  - Given a PostgreSQL store with 3 entries on a canvas
  - When the sync server restarts and the page read runs
  - Then it returns the 3 entries newest first with the same ids, actors, and excerpts
  - And with a store whose insert throws, an edit still reaches every client and the log holds the canvas id and error code

## Dependencies
- REQ-001: the display name on `ConnectionContext` and the REST actor
- ADR-0021: `actorOf` and the sticky map observer of the event stream
- ADR-0023: presence and history design, the merge window, and the cap
- Migrations 001 to 003 and the `canvases` table

## Input Validation

- [ ] Input source: sticky text from Yjs updates and REST writes, and display names from REQ-001
- [ ] Allowed character pattern: any characters. The store uses query parameters only.
- [ ] maximum length: excerpt 80 characters, name 64 characters
- [ ] Failure behaviour: the recorder cuts the excerpt to 80 characters. A failed write logs and drops the entry.
- [ ] Logging policy: logs name the canvas id and the error code. They never show the excerpt or a name.
