-- M-004: canvas ownership, membership, and invites. Additive: changes no existing table.
create table canvases (
  canvas_id text primary key check (canvas_id ~ '^[a-z0-9-]{1,64}$'),
  owner_subject text not null,
  created_at timestamptz not null default now()
);

create table canvas_members (
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  subject text not null,
  email text check (char_length(email) <= 254),
  role text not null check (role in ('owner', 'editor', 'viewer')),
  added_at timestamptz not null default now(),
  primary key (canvas_id, subject)
);

create table canvas_invites (
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  email text not null check (char_length(email) <= 254 and email = lower(email)),
  role text not null check (role in ('editor', 'viewer')),
  invited_by text not null,
  invited_at timestamptz not null default now(),
  primary key (canvas_id, email)
);

