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
