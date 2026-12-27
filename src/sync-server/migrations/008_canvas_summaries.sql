-- 0000165: the home page lists each canvas with its name, phase, and a preview of its kinds (ADR-0181).
-- Additive: the columns copy values from the stored Yjs state at each store. Null means the row predates them.
alter table canvas_documents
  add column name text check (char_length(name) between 1 and 80),
  add column phase text,
  add column preview text[] check (cardinality(preview) <= 6);

-- The list of a person's canvases reads members by subject and invites by email.
create index canvas_members_subject_idx on canvas_members (subject);
create index canvas_invites_email_idx on canvas_invites (email);
