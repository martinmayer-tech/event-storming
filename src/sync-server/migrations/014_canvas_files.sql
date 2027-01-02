-- 0000246: images and files that people and agents place on a board (ADR-0252). Additive: changes no existing table.
-- Each row holds one checked file of at most 10 MiB. The hourly pg_dump carries it to the backups, the drill, and the offsite copy.
-- Both statements may run again (0000209). Undoing an update restores a backup from before this file, and that restore keeps this table.
create table if not exists canvas_files (
  file_id uuid primary key,
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  kind text not null check (kind in ('image', 'file')),
  media_type text not null check (media_type in ('image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/octet-stream')),
  name text not null check (char_length(name) between 1 and 200),
  size integer not null check (size between 0 and 10485760),
  width integer check (width between 1 and 16384),
  height integer check (height between 1 and 16384),
  created_at timestamptz not null default now(),
  created_by text not null,
  created_by_kind text not null check (created_by_kind in ('human', 'agent')),
  bytes bytea not null check (octet_length(bytes) = size),
  check ((kind = 'image') = (width is not null and height is not null))
);

create index if not exists canvas_files_canvas_idx on canvas_files (canvas_id);
