---
title: "Data Contract: Sync Server"
summary: "Defines the PostgreSQL tables the sync server owns, among them the access, agent token, history, and tutorial progress tables. Also covers the in-memory chat numbers and the canvas document schema with its workshop format and notes."
status: "active"
version: "0.9.0"
---
# Data Contract - Sync Server

**Component:** sync-server
**Feature:** 0000007-agent-api
**Owner:** sync-server
**Schema Version:** 0.9.0

## Tables

The sync server stores each canvas as one row in PostgreSQL 16 (ADR-0011). It also holds each loaded canvas as a Yjs document in memory. `board-model` defines the document schema (ADR-0003).

### canvas_documents

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | `text` | no | none | Primary key. Check `canvas_id ~ '^[a-z0-9-]{1,64}$'` |
| state | `bytea` | no | none | The full Yjs state of the canvas |
| updated_at | `timestamptz` | no | `now()` | Set again on a store that changes `state`. A store of the same bytes keeps it (ADR-0181). |
| name | `text` | yes | none | Check `char_length(name) between 1 and 80`. The canvas name, or `Untitled canvas` for a canvas with none. |
| phase | `text` | yes | none | The workshop format of the canvas root, or `big-picture`. The column keeps its old name (ADR-0198). |
| preview | `text[]` | yes | none | Check `cardinality(preview) <= 6`. Up to six sticky kinds, picked evenly from left to right. |

The three summary columns copy the Yjs state at each store, so the canvas list reads no document. A row from before them holds nulls. The first list read that meets one fills it in from `state` (ADR-0181).

**Indexes:**
- The primary key on `canvas_id`.
- `canvas_members_subject_idx` on `canvas_members (subject)`. The canvas list finds a person's canvases with it.
- `canvas_invites_email_idx` on `canvas_invites (email)`. The canvas list finds the invites to a verified email with it.

**Relationships:**
- One row per canvas. No foreign keys.

### schema_migrations

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| version | `text` | no | none | Primary key. The migration file name without `.sql` |
| applied_at | `timestamptz` | no | `now()` | Time the runner recorded the file |

**Indexes:**
- The primary key on `version`.

**Relationships:**
- One row per applied migration file. The runner creates this table itself before it applies any file.

### canvases

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | `text` | no | none | Primary key. Check `canvas_id ~ '^[a-z0-9-]{1,64}$'` |
| owner_subject | `text` | no | none | The `sub` claim of the first signed-in opener |
| created_at | `timestamptz` | no | `now()` | Time of the claim |

**Indexes:**
- The primary key on `canvas_id`.

**Relationships:**
- One row per claimed canvas. A canvas in `canvas_documents` with no row here stays open to a claim.
- `canvas_members` and `canvas_invites` reference it with `on delete cascade`.

### canvas_members

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | `text` | no | none | Part of the primary key. References `canvases (canvas_id)` with `on delete cascade` |
| subject | `text` | no | none | Part of the primary key. The `sub` claim. |
| email | `text` | yes | none | At most 254 code points (ADR-0124). The verified email in lower case, or null when the token carried none. |
| role | `text` | no | none | Check `role in ('owner', 'editor', 'viewer')` |
| added_at | `timestamptz` | no | `now()` | Time the member joined |

**Indexes:**
- The primary key on `(canvas_id, subject)`. The role lookup on each connection uses it.

**Relationships:**
- Many rows per canvas. Exactly one row per canvas holds the role `owner`.

### canvas_invites

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | `text` | no | none | Part of the primary key. References `canvases (canvas_id)` with `on delete cascade` |
| email | `text` | no | none | Part of the primary key. At most 254 code points (ADR-0124). Check `email = lower(email)` |
| role | `text` | no | none | Check `role in ('editor', 'viewer')` |
| invited_by | `text` | no | none | The `sub` claim of the owner who sent the invite |
| invited_at | `timestamptz` | no | `now()` | Set again when the owner repeats an invite |

**Indexes:**
- The primary key on `(canvas_id, email)`.

**Relationships:**
- Many rows per canvas. The server deletes a row when the invitee joins or the owner withdraws it.

### agent_tokens

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| token_id | `uuid` | no | none | Primary key. The server makes it with `crypto.randomUUID`. |
| canvas_id | `text` | yes, for a team token | none | References `canvases (canvas_id)` with `on delete cascade`. Null for a team token (ADR-0194). |
| scope | `text` | no | `canvas` | Check `scope in ('canvas', 'team')`. The check `agent_tokens_scope_canvas` holds that only a canvas token has a canvas. |
| name | `text` | no | none | Check `char_length(name) between 1 and 64`. The server also refuses control characters. |
| role | `text` | no | none | Check `role in ('editor', 'viewer')` |
| token_hash | `bytea` | no | none | Unique. Check `octet_length(token_hash) = 32`. The SHA-256 hash of the whole secret. |
| created_by | `text` | no | none | The `sub` claim of the owner, or of the team Owner or Admin, who issued the token |
| created_at | `timestamptz` | no | `now()` | Time of issue |
| expires_at | `timestamptz` | no | none | 1 to 365 days after `created_at`, 90 by default |
| revoked_at | `timestamptz` | yes | none | Null while the token is active |

**Indexes:**
- The primary key on `token_id`.
- The unique constraint on `token_hash`. The token check finds a token by its hash.
- `agent_tokens_canvas_id_idx` on `canvas_id`. The list and the active count use it.
- `agent_tokens_created_by_idx` on `created_by`. Removing a person revokes their tokens through it.

**Relationships:**
- Many rows per canvas. A canvas holds at most 20 active rows. An active row has no `revoked_at` and an `expires_at` in the future.
- The team holds at most 20 active team tokens, the rows with `scope` `team` (ADR-0194).

**Ownership and retention:**
- `sync-server` owns the table. Only `createPostgresAgentTokenStore` reads or writes it.
- The table never holds a token secret. The server shows the secret once, in the issue response.
- No list, log line, or error holds the secret or the hash.
- Revocation sets `revoked_at` and keeps the row. Expired and revoked rows stay until their canvas goes, and the cascade deletes them. A team token row has no canvas, so it stays.
- Data classification: internal. The hashes count as secret.

### agent_token_canvases

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| token_id | `uuid` | no | none | References `agent_tokens (token_id)` with `on delete cascade` |
| canvas_id | `text` | no | none | References `canvases (canvas_id)` with `on delete cascade` |
| created_at | `timestamptz` | no | `now()` | The time the team token created the board |

**Indexes:**
- The primary key on `(token_id, canvas_id)`.
- `agent_token_canvases_canvas_id_idx` on `canvas_id`. The cascade from a deleted canvas uses it.

**Relationships:**
- Many rows per team token, at most 100. Each row names a board the token created, and the token reaches only these boards (ADR-0194).

**Ownership and retention:**
- `sync-server` owns the table. Only `createPostgresAgentTokenStore` reads or writes it.
- A row goes with its token or its canvas, through the cascades.
- Data classification: internal.

### canvas_history

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| entry_id | `bigserial` | no | sequence | Primary key. The API sends it as a decimal string `id`, and `before` pages by it. |
| canvas_id | `text` | no | none | References `canvases (canvas_id)` with `on delete cascade` |
| at | `timestamptz` | no | `now()` | Time of the change. A merge sets it again. |
| actor_kind | `text` | no | none | Check `actor_kind in ('human', 'agent')` |
| actor_id | `text` | no | none | The `sub` claim of a person or the token id of an agent, as on the event stream |
| actor_name | `text` | no | none | Check `char_length(actor_name) between 1 and 64`. The display name at write time. |
| action | `text` | no | none | Check `action in ('add', 'update', 'delete')` |
| sticky_id | `text` | no | none | The sticky UUID |
| sticky_kind | `text` | no | none | The sticky kind. A delete keeps the kind before it. |
| excerpt | `text` | no | none | Check `char_length(excerpt) <= 80`. The first 80 characters of the sticky text. A delete keeps the text before it. |

**Indexes:**
- The primary key on `entry_id`.
- `canvas_history_canvas_entry_idx` on `(canvas_id, entry_id desc)`. The page read and the cap delete use it.
- The cap delete runs on the first insert per canvas after start, then on every 100th insert. It keeps the newest 9,901 rows, so a canvas never holds more than 10,000 (ADR-0028).

**Relationships:**
- Many rows per canvas, one per sticky change. An update by the same actor to the same sticky within 5 s merges into its latest row and sets `at` and `excerpt` again.

**Ownership and retention:**
- `sync-server` owns the table. Only `createPostgresHistoryStore` reads or writes it. The history recorder writes, and `GET /history` reads.
- Each insert keeps the newest 10,000 rows per canvas. The same transaction deletes every older row of that canvas.
- The cascade deletes the rows when their canvas goes.
- Personal data: `actor_name` holds display names. A person's name is the verified `preferred_username`, or "Person " plus 8 subject characters. It never holds an email.
- `excerpt` holds text that people and agents wrote. Readers treat it as untrusted data.
- No log line holds a name or an excerpt. A failed write logs the canvas id and the error code only.
- Data classification: internal, with personal data.

### tutorial_progress

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | `text` | no | none | References `canvases (canvas_id)` with `on delete cascade` |
| subject | `text` | no | none | The `sub` claim of the person, from the verified token |
| record | `jsonb` | no | none | The version 3 progress record of ADR-0044. canvas-web owns its format. |
| updated_at | `timestamptz` | no | `now()` | Time of the last write |

**Indexes:**
- The primary key on `(canvas_id, subject)`. The read and the upsert use it.

**Relationships:**
- At most one row per person and canvas (ADR-0045).

**Ownership and retention:**
- `sync-server` owns the table. Only `createPostgresTutorialProgressStore` reads or writes it, for `GET` and `PUT /tutorial-progress`.
- A write replaces the record. The cascade deletes the rows when their canvas goes. Sign-out keeps them.
- The server checks the outer shape: version 3, a step id of 1 to 64 characters, a snapshot, and at most 3 event names. It caps a body at 256 KiB.
- The record holds sticky ids, kinds, positions, the phase, event names, and a boolean. It holds no sticky text, email, or name.
- No log line holds a record. A refusal logs the route, the canvas id, and the code.
- Data classification: internal.

### canvas_snapshots

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| snapshot_id | `uuid` | no | none | Primary key |
| canvas_id | `text` | no | none | References `canvases (canvas_id)` with `on delete cascade` |
| name | `text` | no | none | Check `char_length(name) between 1 and 80` |
| step | `text` | yes | none | The workshop step at the save, or null with no step |
| format | `text` | no | none | The workshop format at the save |
| automatic | `boolean` | no | `false` | True for a snapshot that a step change saved |
| created_at | `timestamptz` | no | `now()` | Time of the save |
| created_by | `text` | no | none | The `sub` claim of a person or the token id of an agent |
| created_by_kind | `text` | no | none | Check `created_by_kind in ('human', 'agent')` |
| created_by_name | `text` | no | none | Check `char_length(created_by_name) between 1 and 64` |
| sticky_count | `integer` | no | none | Check `sticky_count >= 0` |
| board_hash | `text` | no | none | SHA-256 of the stickies, lanes, frames, and connectors. An automatic save skips a board that matches the newest snapshot. |
| state | `bytea` | no | none | Check `octet_length(state) <= 8388608`. The Yjs state of the board document. |

**Indexes:**
- The primary key on `snapshot_id`.
- `canvas_snapshots_canvas_created_idx` on `(canvas_id, created_at desc)`. The list, the count, and the replace of the oldest automatic snapshot use it.

**Relationships:**
- At most 50 rows per canvas. A save runs under a transaction advisory lock per canvas, so two saves never pass the cap together (ADR-0210).

**Ownership and retention:**
- `sync-server` owns the table. Only `createPostgresSnapshotStore` reads or writes it, for the snapshot routes and the step recorder.
- A snapshot stays until a person or token deletes it, or until an automatic save at the cap replaces the oldest automatic one. The cascade deletes the rows when their canvas goes.
- `state` holds the board document with no ballot of an unrevealed vote and no hidden reaction. It never holds awareness state: no cursor, outline, or lock.
- Personal data: `created_by_name` holds a display name, and `state` holds the `people` root of the board. The routes send no `created_by` subject.
- `name` and `state` hold text that people and agents wrote. Readers treat it as untrusted data.
- A failed automatic save logs `snapshot-save-failed` with the canvas id and the error code only.
- Data classification: internal, with personal data.

### canvas_files

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| file_id | `uuid` | no | none | Primary key |
| canvas_id | `text` | no | none | References `canvases (canvas_id)` with `on delete cascade` |
| kind | `text` | no | none | Check `kind in ('image', 'file')` |
| media_type | `text` | no | none | A checked image type, or `application/octet-stream` for any other file |
| name | `text` | no | none | Check `char_length(name) between 1 and 200`. The cleaned file name |
| size | `integer` | no | none | Check `size between 0 and 10485760` |
| width, height | `integer` | yes | none | The image size, 1 to 16,384 pixels. Set for an image only |
| created_at | `timestamptz` | no | `now()` | Time of the upload |
| created_by | `text` | no | none | The `sub` claim of a person or the token id of an agent |
| created_by_kind | `text` | no | none | Check `created_by_kind in ('human', 'agent')` |
| bytes | `bytea` | no | none | Check `octet_length(bytes) = size`. An image holds no metadata after the check |

**Indexes:**
- The primary key on `file_id`.
- `canvas_files_canvas_idx` on `canvas_id`. The cap count and the reads use it.

**Relationships:**
- At most 500 rows and 200 MB per canvas. An upload runs under a transaction advisory lock per canvas, so two uploads never pass the caps together (ADR-0252).
- An `image`, `file`, or `link` item names a row by `file_id`. Deleting the item keeps the row, so an undo finds its file again.

**Ownership and retention:**
- `sync-server` owns the table. Only `createPostgresBoardFileStore` reads or writes it, for the file and link routes.
- A row stays while its canvas stays. The cascade deletes the rows when their canvas goes. The hourly dump carries the table to the backups, the drill, the offsite copy, and the rebuild.
- Readers treat `name` and the bytes of a file as untrusted. The server serves them with `nosniff`, a sandbox policy, and an attachment disposition for any file that is not a checked image.
- No log holds a name or the bytes.
- Data classification: internal. An uploaded file may hold personal data.

### Presence registry

The presence registry lives in sync-server memory only. It keeps one map per canvas, with one entry per present actor. Each entry holds `kind`, `id`, `name`, and `lastSeenAt`. No table stores it, so a restart clears it. It holds the same display names as `canvas_history`.

### Chat numbers

The proximity service keeps chat, in its own memory (ADR-0213). The sync server holds no chat text. It keeps one map per canvas in memory, from each message id of the service to its `seq`, with at most 400 entries. No table stores it, so a restart numbers the kept messages again.

### Canvas document

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| stickies | `Y.Map<Y.Map>` | no | empty map | Key is the sticky UUID |
| canvas | `Y.Map` | yes, absent until a writer first sets the phase or the name | none | Holds the keys `phase` (ADR-0024) and `name` (ADR-0181) |
| lanes | `Y.Map<Y.Map>` | yes, absent until a writer adds the first lane | none | Key is the lane UUID. At most 50 (ADR-0190). |
| frames | `Y.Map<Y.Map>` | yes, absent until a writer adds the first frame | none | Key is the frame UUID. At most 500. |
| connectors | `Y.Map<Y.Map>` | yes, absent until a writer adds the first connector | none | Key is the connector UUID. At most 20,000. |
| workshop | `Y.Map` | yes, absent until an owner first sets a workshop key | none | The facilitator state of ADR-0191. Only an owner changes it. |
| votes | `Y.Map<string[]>` | yes, absent until the first vote | none | Key is a subject. One ballot per person, at most 1,000 ballots. |
| pins | `Y.Map<string[]>` | yes, absent until the first pin | none | Key is a subject. At most 1,000 pin lists. |
| reactions | `Y.Map<object>` | yes, absent until the first reaction | none | Key is a subject. At most 1,000 reaction entries (ADR-0206). |
| people | `Y.Map<string>` | yes, absent until the server records the first name | none | Key is a subject. Only the server writes it. At most 1,000 names. |

### Canvas root

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| phase | string | yes | `big-picture` on read | The workshop format, one of `big-picture`, `process-modelling`, and `software-design` in `FORMATS`. The key keeps its old name (ADR-0198). |
| name | string | yes | `Untitled canvas` on read | 1 to 80 code points with no space at either end. No control, line separator, bidi control, or lone surrogate character (ADR-0181). The map holds no other key. |

### Sticky

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | random UUID | Equals the map key |
| kind | string | yes, on stickies from 0.1.0 | `domain-event`, on write and on read | One of the thirteen ids in `STICKY_KINDS` (ADR-0006, ADR-0007, ADR-0188, ADR-0190, ADR-0193) |
| text | string | no | none | 0 to 500 characters |
| x | number | no | none | Finite |
| y | number | no | none | Finite |
| createdAt | number | no | `Date.now()` | Milliseconds since the epoch |
| note | string | yes | none, absent until set | 1 to 500 characters, the technology note (ADR-0024). An empty string in a write clears it. |
| pivotal | boolean | yes | none, absent until set | Only `true`. A write of `false` deletes the key (ADR-0190). |
| author | string | yes | none, absent on a sticky from before ADR-0191 | The subject of the writer, 1 to 200 characters with no control or bidi control character. A REST create writes the caller's subject. The canvas file leaves it out. |
| validated | boolean | yes | none, absent until set | Only `true`, on a domain event the walk-through checked. A write of `false` deletes the key (ADR-0191). |
| resolved | boolean | yes | none, absent until set | Only `true`, on a hotspot the group resolved. A write of `false` deletes the key (ADR-0191). |
| rephrase | boolean | yes | none, absent until set | Only `true`, on a sticky flagged to reword. A write of `false` deletes the key (ADR-0193). |
| pivotalLabel | string | yes | none | Deprecated. Boards from before ADR-0198 may hold 1 to 80 code points here. Readers drop it, any write to `pivotal` deletes it, and no path writes it now. |
| batch | string | yes | none, absent unless an agent batch added the sticky | A UUID, the agent batch of ADR-0194. The key stays for good, and undo deletes the sticky (ADR-0197). The canvas file leaves it out. |
| event | string | yes | none, absent unless an agent batch linked the sticky | A sticky UUID, the domain event the batch linked it to. Readers trust it while the sticky stays in that event's column. The canvas file keeps it (ADR-0202). |

### Lane, frame, and connector

| Map | Column | Type | Constraints |
|-----|--------|------|------------|
| lane | id, name, y, height, createdAt | string, string, number, number, number | `id` equals the key. `name` holds 1 to 80 code points with no line break. `y` is a coordinate, and `height` runs from 40 to 100,000. |
| frame | id, name, x, y, width, height, createdAt | string, string, number, number, number, number, number | As a lane, with `x` a coordinate and `width` from 40 to 100,000 |
| connector | id, from, to, createdAt | string, string, string, number | `from` and `to` are sticky UUIDs that differ. A reader skips a connector whose end the canvas no longer holds. |
| lane, frame, connector | batch, author | string, string | Optional. An agent batch writes both: the batch UUID and the writer's subject. Undo deletes the object (ADR-0197). |
| move record | id, author, createdAt, places | string, string, number, list | In the `moves` root. `id` is the batch UUID. Each place holds a `root`, an object `id`, and the `from` and `to` fields of that root. The board keeps the newest 20. Undo puts back each object that still sits at `to`, then deletes the record (ADR-0202). |

### Workshop roots

| Root | Key | Value | Constraints |
|------|-----|-------|------------|
| workshop | `step` | string | One of the nine ids in `WORKSHOP_STEPS` |
| workshop | `timerEndsAt`, `timerSeconds` | number, integer | `timerEndsAt` is a finite time of 0 or more in milliseconds since the epoch. `timerSeconds` runs from 1 to 7,200. |
| workshop | `holdHotspots` | boolean | Only `true`. The key is absent while the hold is off. |
| workshop | `narrator` | string | The subject of the owner whose view others follow |
| workshop | `voteState`, `votesEach` | string, integer | `open` or `revealed`, and 1 to 10 votes each |
| workshop | `askedMissing` | boolean | Only `true`, the owner's wrap-up tick (ADR-0193). The key is absent until ticked. The root holds no other key. |
| votes | subject | list of strings | Up to 10 sticky UUIDs. A UUID may repeat, as two votes on one item. |
| pins | subject | list of strings | Up to 100 sticky UUIDs |
| reactions | subject | object | Up to 500 sticky UUIDs, each with a list of distinct reaction ids: `thumbs-up`, `thumbs-down`, `heart`, `laugh`, `surprise`, `question`, and `fire` (ADR-0206) |
| workshop | `hideReactions` | boolean | The owner's choice to hide reactions while a vote is open (ADR-0206) |
| workshop | `guideDone` | array of strings | The format guide steps the owner ticked done, each a known step id, with no repeat (ADR-0207) |
| people | subject | string | The verified display name under the canvas name rule, or `Someone` |

**Indexes:**
- None

**Relationships:**
- Each sticky belongs to one canvas document.

## Invariants

- Only `board-model` functions write the `stickies` map, the `canvas` root, and the `lanes`, `frames`, and `connectors` roots.
- `board-model` functions write the `workshop`, `votes`, `pins`, and `people` roots too (ADR-0191). The update check lets only an owner change `workshop`. A person changes only their own ballot and pins, and an owner may clear any ballot. The same functions write the `reactions` root, and a person changes only their own entry (ADR-0206). A viewer gives no reaction.
- Only the server writes the `people` root, from verified token data. No client and no REST write may change a workshop root.
- Only the server's REST writes add or change a `moves` record. A live connection may only delete one, which the **History** panel's undo does (ADR-0202).
- Reactions travel in the shared document too, so a member who reads it can see who reacted, even while the app hides them (ADR-0206).
- Ballots travel in the shared document, so any member who reads the raw document can see them. The app hides them until the reveal, and the workshop route gives results only after it.
- The workshop format guides the palette and legend only. No write path refuses a kind because of the format.
- Only `board-model` functions read the raw sticky maps, so every reader gets the `kind` default.
- `board-model` rejects an unknown kind with a `RangeError` and writes nothing.
- A delete wins over a concurrent field update of the same sticky.
- A canvas id matches `^[a-z0-9-]{1,64}$`. The table check repeats the rule.
- `sync-server` owns `canvas_documents`, `schema_migrations`, `canvases`, `canvas_members`, `canvas_invites`, `agent_tokens`, `agent_token_canvases`, `canvas_history`, `tutorial_progress`, and `canvas_snapshots`. No other component reads or writes them.
- A display name comes from verified token data only, never from client awareness state or an email.
- The history recorder records every writer, with or without an open event stream. It skips a transaction with no known actor.
- The server checks every Yjs update and every REST write against the sticky rules before the live document changes (ADR-0020). It checks only the stickies that an update touches, so old stored data still loads.
- A sticky map holds all its fields from its first update. A sticky written one field per transaction fails the check (Q-20).
- An agent token binds to one canvas and one role, `editor` or `viewer`. It never holds `owner`. A team token binds to no canvas and reaches only the boards in `agent_token_canvases` (ADR-0194).
- The first signed-in opener of an unclaimed canvas id becomes its owner. `insert ... on conflict do nothing` on `canvases` decides a race, and the owner row follows in the same transaction.
- An invite turns into membership only for a token with `email_verified: true` and a matching lower-case email. The same transaction deletes the invite.
- An owner row never changes role and never leaves `canvas_members`. The sharing API refuses both with 409.
- A put for the email of a current member changes that member's role and writes no invite.
- Access queries take every value as a parameter. Logs hold the canvas id and the subject, and never an email address.
- Each canvas has at most one row. A store replaces the whole `state` value.
- The runner applies each migration file in one transaction, under `pg_advisory_lock`. It applies each file once.
- Migrations stay additive. A destructive change needs human approval.

## Migration History

| ID | Version | Description | Status | Destructive |
|----|---------|------------|--------|------------|
| M-001 | 0.1.0 | Initial schema | applied | no |
| M-002 | 0.2.0 | Add sticky kind | applied | no |
| M-003 | 0.4.0 | Create `canvas_documents` | applied | no |
| M-004 | 0.5.0 | Create `canvases`, `canvas_members`, and `canvas_invites` | applied | no |
| M-005 | 0.7.0 | Create `agent_tokens` | applied | no |
| M-006 | 0.9.0 | Create `canvas_history` | applied | no |
| M-007 | 0.10.0 | Add canvas phase and sticky note | applied | no |
| M-008 | 0.11.0 | Create `tutorial_progress` | applied | no |
| M-009 | 0.12.0 | Add the canvas summary columns and the list indexes | proposed | no |
| M-010 | 0.13.0 | Add the confirm token columns to `pending_email_changes` | proposed | no |
| M-011 | 0.14.0 | Add the sticky pivotal flag and the lanes, frames, and connectors roots | proposed | no |
| M-012 | 0.15.0 | Add the sticky author and walk-through ticks and the workshop, votes, pins, and people roots | proposed | no |
| M-013 | 0.16.0 | Add the glossary kind, the sticky rephrase flag, and the workshop askedMissing key | proposed | no |
| M-014 | 0.17.0 | Add the agent token scope and `agent_token_canvases` | proposed | no |
| M-015 | 0.18.0 | Add the sticky batch field | proposed | no |
| M-016 | 0.19.0 | Add the sticky event link and the moves root | proposed | no |
| M-017 | 0.20.0 | Create `canvas_snapshots` | proposed | no |
| M-021 | 0.21.0 | Create `canvas_files` | proposed | no |

M-002 is additive (ADR-0007). The `board-model` code applies it: `addSticky` writes `kind`, and `listStickies` reads a missing `kind` as `domain-event`. No step rewrites stored data. The proposal is `migrations/proposed-add-sticky-kind.md`.

M-003 is additive (ADR-0011). The file `src/sync-server/migrations/001_canvas_documents.sql` creates `canvas_documents`, and the runner creates `schema_migrations`. The proposal is `migrations/proposed-canvas-documents-table.md`.

M-004 is additive (ADR-0014). The file `src/sync-server/migrations/002_canvas_access.sql` creates the three access tables and changes no existing table. The proposal is `migrations/proposed-canvas-access-tables.md`.

M-005 is additive (ADR-0019). The file `src/sync-server/migrations/003_agent_tokens.sql` creates `agent_tokens` and its index, and changes no existing table. The proposal is `migrations/proposed-agent-tokens.md`.

M-006 is additive (ADR-0023). The file `src/sync-server/migrations/004_canvas_history.sql` creates `canvas_history` and its index, and changes no existing table. The proposal is `migrations/proposed-canvas-history.md`.

M-007 is additive (ADR-0024). It changes no table. The `board-model` code adds the optional sticky `note` and the `canvas` root with its `phase`. It reads a missing phase as `big-picture` and a missing note as no note. No step rewrites stored data. The proposal is `migrations/proposed-phase-and-notes.md`.

M-008 is additive (ADR-0045). The file `src/sync-server/migrations/005_tutorial_progress.sql` creates `tutorial_progress` and changes no existing table. The proposal is `migrations/proposed-tutorial-progress.md`.

M-009 is additive (ADR-0181). The file `src/sync-server/migrations/008_canvas_summaries.sql` adds three nullable columns to `canvas_documents` and two indexes. It rewrites no stored data. The proposal is `migrations/proposed-canvas-summaries.md`.

M-010 is additive (ADR-0182). The file `src/sync-server/migrations/009_email_change_confirm.sql` adds two nullable columns to `pending_email_changes`: `confirm_token_hash`, unique, and `confirmed_at`. A row from before them needs no confirmation. The proposal is `migrations/proposed-email-change-confirm.md`.

M-017 is additive (ADR-0210). The file `src/sync-server/migrations/011_canvas_snapshots.sql` creates `canvas_snapshots` and its index, and changes no existing table. The proposal is `migrations/proposed-board-snapshots.md`.

With `SYNC_STORAGE=memory`, `createMemorySnapshotStore` keeps snapshots in memory under the same caps. With `SYNC_STORAGE=memory`, `createMemoryAccessStore`, `createMemoryAgentTokenStore`, `createMemoryHistoryStore`, and `createMemoryTutorialProgressStore` keep the same data in memory under the same rules. A restart loses it.

M-011 is additive (ADR-0190). It changes no table. The `board-model` code adds the optional sticky `pivotal` flag and three new document roots. A canvas without them reads as one with no lanes, frames, or connectors. No step rewrites stored data. The proposal is `migrations/proposed-board-objects.md`.

M-012 is additive (ADR-0191). It changes no table. The `board-model` code adds the optional sticky `author`, `validated`, and `resolved` fields and four new document roots. A canvas without them reads as one with no workshop state, no votes, no pins, and no recorded names. No step rewrites stored data. The proposal is `migrations/proposed-workshop.md`.

M-013 is additive (ADR-0193). It changes no table. The `board-model` code adds the `glossary` kind, the optional sticky `rephrase` flag, and the `askedMissing` key in the `workshop` root. A canvas without them reads as one with no flagged sticky and no wrap-up tick. No step rewrites stored data. The proposal is `migrations/proposed-guided-content.md`.

M-014 is additive (ADR-0194). The file `src/sync-server/migrations/010_team_agent_tokens.sql` makes `agent_tokens.canvas_id` nullable and adds `scope` with the default `canvas`. It adds a check, an index on `created_by`, and the `agent_token_canvases` table. Each older row reads as a canvas token. The proposal is `migrations/proposed-team-agent-tokens.md`.

M-015 is additive (ADR-0194). It changes no table. The `board-model` code adds the optional sticky `batch` field, a UUID. A sticky without it reads as kept. The canvas file leaves the field out. No step rewrites stored data. The proposal is `migrations/proposed-agent-batches.md`.

M-016 is additive (ADR-0202). It changes no table. The `board-model` code adds the optional sticky `event` field and the `moves` root. A canvas without them reads as one with no links and no moves. No step rewrites stored data. The proposal is `migrations/proposed-batch-moves.md`.

M-021 is additive (ADR-0252). The file `src/sync-server/migrations/014_canvas_files.sql` creates `canvas_files` and its index, and changes no existing table. The proposal is `migrations/proposed-canvas-files.md`.
