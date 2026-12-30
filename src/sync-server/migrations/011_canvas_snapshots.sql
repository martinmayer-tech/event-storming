-- 0000198: board snapshots at points in time (ADR-0210). Additive: changes no existing table.
-- Each row holds the Yjs state of the board document, with who saved it and at which workshop step.
-- Both statements may run again (0000209). Undoing an update restores a backup from before this file, and that restore keeps this table.
create table if not exists canvas_snapshots (
  snapshot_id uuid primary key,
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  step text,
  format text not null,
  automatic boolean not null default false,
  created_at timestamptz not null default now(),
  created_by text not null,
  created_by_kind text not null check (created_by_kind in ('human', 'agent')),
  created_by_name text not null check (char_length(created_by_name) between 1 and 64),
  sticky_count integer not null check (sticky_count >= 0),
  board_hash text not null,
  state bytea not null check (octet_length(state) <= 8388608)
);

create index if not exists canvas_snapshots_canvas_created_idx on canvas_snapshots (canvas_id, created_at desc);
