-- M-008: per-person tutorial progress on each canvas (ADR-0045). Additive: changes no existing table.
create table tutorial_progress (
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  subject text not null,
  record jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (canvas_id, subject)
);
