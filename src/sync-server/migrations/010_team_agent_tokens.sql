-- 0000183: team agent tokens (ADR-0194). A team token has no canvas and creates its own boards.
-- Additive: a nullable canvas, a scope that defaults to canvas, and one new table.
alter table agent_tokens alter column canvas_id drop not null;
alter table agent_tokens add column scope text not null default 'canvas' check (scope in ('canvas', 'team'));
alter table agent_tokens add constraint agent_tokens_scope_canvas check ((scope = 'canvas') = (canvas_id is not null));
create index agent_tokens_created_by_idx on agent_tokens (created_by);

-- The boards each team token created. It works on these and on no other board.
create table agent_token_canvases (
  token_id uuid not null references agent_tokens (token_id) on delete cascade,
  canvas_id text not null references canvases (canvas_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (token_id, canvas_id)
);

create index agent_token_canvases_canvas_id_idx on agent_token_canvases (canvas_id);
