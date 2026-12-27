# REQ-002: A person changes their own name and email

Only Owners and Admins could edit themselves, on the team page.

## Acceptance criteria

- AC-1: **Save changes** sends the changed name fields, and they apply at once.
- AC-2: `PATCH /api/v1/team/me` refuses a role with `403 not-allowed`, and any other field or a bad value with `400`. Nothing changes then.
- AC-3: a new email waits until the person opens the link sent to the new address. The page says so while it waits. The confirmed address turns verified.
- AC-4: the old address hears of every own change and can block it. An Owner's own new email also waits three days.
- AC-5: a link stops working after seven days, after a newer request, or once used. A taken address answers `409 person-exists`.

## Out of scope

Cancelling a waiting change. Changing the username.
