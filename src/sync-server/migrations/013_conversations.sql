-- 0000214: direct and group chat on a board (ADR-0216). Additive: changes no existing table.
-- A conversation is a direct pair or a named group of one board. Only its members read it.
-- Every statement may run again (0000209). Undoing an update restores a backup from before this file, and that restore keeps these tables.
create table if not exists canvas_conversations (
  conversation_id uuid primary key,
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  kind text not null check (kind in ('direct', 'group')),
  -- A group has a name. A direct pair has none.
  name text check (name is null or char_length(name) between 1 and 40),
  -- A direct pair: its two subjects, sorted, as a JSON array. A group has none.
  pair_key text,
  created_by text not null,
  created_at timestamptz not null default now(),
  check ((kind = 'group') = (name is not null)),
  check ((kind = 'direct') = (pair_key is not null))
);

create unique index if not exists canvas_conversations_pair_idx on canvas_conversations (canvas_id, pair_key) where pair_key is not null;
create unique index if not exists canvas_conversations_group_name_idx on canvas_conversations (canvas_id, lower(name)) where name is not null;

create table if not exists canvas_conversation_members (
  conversation_id uuid not null references canvas_conversations (conversation_id) on delete cascade,
  subject text not null,
  -- The last name the server knew for the member, from verified data only (ADR-0023).
  name text not null check (char_length(name) between 1 and 64),
  -- The highest message number the member has read.
  read_seq bigint not null default 0,
  primary key (conversation_id, subject)
);

create index if not exists canvas_conversation_members_subject_idx on canvas_conversation_members (subject);

create table if not exists canvas_conversation_messages (
  seq bigserial primary key,
  conversation_id uuid not null references canvas_conversations (conversation_id) on delete cascade,
  sender_subject text not null,
  sender_kind text not null check (sender_kind in ('human', 'agent')),
  sender_name text not null check (char_length(sender_name) between 1 and 64),
  body text not null check (char_length(body) between 1 and 500),
  sent_at timestamptz not null default now()
);

create index if not exists canvas_conversation_messages_conversation_idx on canvas_conversation_messages (conversation_id, seq);
