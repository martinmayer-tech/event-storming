# REQ-001: Team rules

The human set stricter rules for who manages whom, who inherits boards, and what removal does.

## Acceptance criteria

- AC-1: an Owner manages Admins and Members, and an Admin manages Members. Nobody edits or removes a person of the same or a higher role, and nobody changes their own role. An Owner can still add an Owner.
- AC-2: only a confirmed, enabled Owner or Admin other than the person can inherit their boards.
- AC-3: removing a person who owns no boards asks for no inheritor.
- AC-4: removal deletes the account. Nobody can restore it, and the same user name can join again as a new person.
