-- M-009: requests to support to remove an Owner or change their role (0000160). Additive: changes no existing table.
create table support_requests (
  id uuid primary key,
  kind text not null check (kind in ('remove-owner', 'change-owner-role')),
  requester_subject text not null,
  target_subject text not null,
  new_role text check (new_role in ('admin', 'member')),
  inheritor_subject text,
  reasons text not null check (char_length(reasons) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decision_note text,
  check ((kind = 'change-owner-role') = (new_role is not null))
);

-- One pending request per person at a time.
create unique index support_requests_pending_target_idx on support_requests (target_subject) where status = 'pending';
