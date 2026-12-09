create table canvas_documents (
  canvas_id text primary key check (canvas_id ~ '^[a-z0-9-]{1,64}$'),
  state bytea not null,
  updated_at timestamptz not null default now()
);
