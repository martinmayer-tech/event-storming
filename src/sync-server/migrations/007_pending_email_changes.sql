-- 0000161: an Owner's new email waits three days, and the old address can block it. Additive: changes no existing table.
create table pending_email_changes (
  id uuid primary key,
  subject text not null,
  old_email text not null,
  new_email text not null,
  requested_by text not null,
  block_token_hash text not null unique,
  created_at timestamptz not null,
  applies_at timestamptz not null,
  status text not null check (status in ('pending', 'applied', 'blocked'))
);

-- One pending change per person. A new request replaces the old one.
create unique index pending_email_changes_one_pending on pending_email_changes (subject) where status = 'pending';
create index pending_email_changes_due on pending_email_changes (applies_at) where status = 'pending';
