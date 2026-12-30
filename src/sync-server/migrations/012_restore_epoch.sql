-- 0000208: the restore epoch (ADR-0214). Additive: changes no existing table.
-- `deploy/server/restore.sh` writes a new epoch after each restore. A page that brings an older one reloads.
-- Both statements may run again, because a restore can bring back a migrations table from before this file.
create table if not exists restore_epoch (
  only_row boolean primary key default true check (only_row),
  epoch text not null
);

insert into restore_epoch (only_row, epoch) values (true, '0') on conflict (only_row) do nothing;
