---
title: "Migration proposal: agent tokens table"
summary: "Adds the agent_tokens table for canvas-bound agent tokens. Additive and non-destructive."
status: "proposed"
version: "0.7.0"
---
# Migration proposal - agent tokens table

**Component:** sync-server
**Feature:** 0000007-agent-api
**Migration ID:** M-005
**Schema version:** 0.6.0 to 0.7.0
**Destructive:** no
**Decision:** ADR-0019, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/003_agent_tokens.sql` creates one table and one index. It changes no existing table.

`agent_tokens`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| token_id | uuid | no | none | Primary key |
| canvas_id | text | no | none | References `canvases` with `on delete cascade` |
| name | text | no | none | 1 to 64 characters |
| role | text | no | none | One of `editor` or `viewer` |
| token_hash | bytea | no | none | Unique. Exactly 32 bytes, the SHA-256 hash of the token. |
| created_by | text | no | none | The owner's `sub` claim |
| created_at | timestamptz | no | `now()` | none |
| expires_at | timestamptz | no | none | none |
| revoked_at | timestamptz | yes | none | Null while the token is active |

The index `agent_tokens_canvas_id_idx` covers `canvas_id`. It serves the token list and the count of active tokens per canvas. The unique constraint on `token_hash` serves the lookup by hash.

The change drops nothing and renames nothing. It needs no human approval, because it only adds a table.

## SQL

```sql
-- M-005: agent tokens bound to one canvas and one role. Additive: changes no existing table.
create table agent_tokens (
  token_id uuid primary key,
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 64),
  role text not null check (role in ('editor', 'viewer')),
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  created_by text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

create index agent_tokens_canvas_id_idx on agent_tokens (canvas_id);
```

## Data steps

- No agent token exists before this migration.
- The server generates `token_id` with `crypto.randomUUID`, so the migration needs no database extension.
- The server applies the file once at start-up, inside one transaction, under `pg_advisory_lock`, as for M-004.

## Compatibility

- A server at 0.6.0 ignores the new table, so a rollback keeps working with canvases and members.
- A server with `SYNC_STORAGE` set to `memory` keeps agent tokens in memory. They do not survive a restart in that mode.
- The test helper `pg.ts` adds `agent_tokens` to its list of tables to drop.

## Backup plan

Operators back up the database with `pg_dump` before an upgrade. The new table holds no data at first.
