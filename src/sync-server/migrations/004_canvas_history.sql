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
