---
title: "Migration proposal: canvas history table"
summary: "Adds the canvas_history table for the per-canvas change history. Additive and non-destructive."
status: "proposed"
version: "0.9.0"
---
# Migration proposal - canvas history table

**Component:** sync-server
**Feature:** 0000009-presence-history
**Migration ID:** M-006
**Schema version:** 0.8.0 to 0.9.0
**Destructive:** no
**Decision:** ADR-0023, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/004_canvas_history.sql` creates one table and one index. It changes no existing table.

`canvas_history`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| entry_id | bigserial | no | sequence | Primary key |
| canvas_id | text | no | none | References `canvases` with `on delete cascade` |
| at | timestamptz | no | `now()` | none |
| actor_kind | text | no | none | One of `human` or `agent` |
| actor_id | text | no | none | The `sub` claim for a person, the token id for an agent |
| actor_name | text | no | none | 1 to 64 characters |
| action | text | no | none | One of `add`, `update`, or `delete` |
| sticky_id | text | no | none | none |
| sticky_kind | text | no | none | none |
| excerpt | text | no | none | At most 80 characters |

The index `canvas_history_canvas_entry_idx` covers `(canvas_id, entry_id desc)`. It serves the newest-first history page and the cap delete.

The table holds no email. `actor_name` holds the `preferred_username`, the "Person" fallback, or the agent token name.

The change drops nothing and renames nothing. It needs no human approval, because it only adds a table.

## SQL

```sql
-- M-006: per-canvas change history. Additive: changes no existing table.
create table canvas_history (
  entry_id bigserial primary key,
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  at timestamptz not null default now(),
  actor_kind text not null check (actor_kind in ('human', 'agent')),
  actor_id text not null,
  actor_name text not null check (char_length(actor_name) between 1 and 64),
  action text not null check (action in ('add', 'update', 'delete')),
  sticky_id text not null,
  sticky_kind text not null,
  excerpt text not null check (char_length(excerpt) <= 80)
);

create index canvas_history_canvas_entry_idx on canvas_history (canvas_id, entry_id desc);
```

## Cap rule

The store keeps at most 10,000 rows per canvas. Each insert runs the cap delete in the same transaction:

```sql
delete from canvas_history
where canvas_id = $1
  and entry_id < (
    select entry_id from canvas_history
    where canvas_id = $1
    order by entry_id desc
    offset 9999 limit 1
  );
```

The subquery finds the 10,000th newest row. The delete removes every older row of that canvas. With fewer rows the subquery returns null, and the delete removes nothing.

A merge within the 5 s window updates the latest row in place. It adds no row, so the cap delete skips it.

## Data steps

- No history entry exists before this migration. The recorder starts with the first edit after the upgrade.
- The server applies the file once at start-up, inside one transaction, under `pg_advisory_lock`, as for M-005.

## Compatibility

- A server at 0.8.0 ignores the new table, so a rollback of the server keeps canvases, members, and agent tokens working.
- A server with `SYNC_STORAGE` set to `memory` keeps history in a memory store with the same interface. History does not survive a restart in that mode.
- The test helper `pg.ts` adds `canvas_history` to its list of tables to drop.

## Backup plan

Operators back up the database with `pg_dump` before an upgrade. The new table holds no data at first.

## Rollback

```sql
drop table canvas_history;
```

The rollback drops a table and loses every history entry. Drop table is destructive, so the human approves it before anyone runs it. The agent never runs it.

## Data contract update

On merge, the living docs unit adds the `canvas_history` table to `src/sync-server/docs/data-contract.md`. It also adds the migration row `M-006 | 0.9.0 | Add canvas history | applied | no`.
