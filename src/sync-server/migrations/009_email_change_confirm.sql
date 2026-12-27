-- 0000166: a person's own new email waits until they confirm it from the new address (ADR-0182).
-- Additive: two nullable columns. A row from before the change needs no confirmation.
alter table pending_email_changes add column confirm_token_hash text unique;
alter table pending_email_changes add column confirmed_at timestamptz;
