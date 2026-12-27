# REQ-003: Change password, behind the sign-in

A person could set a password only through the invitation link.

## Acceptance criteria

- AC-1: **Change password** sends the person to the sign-in service's new-password page with `kc_action=UPDATE_PASSWORD`.
- AC-2: the person comes back to `/account`, which says whether the password changed.
- AC-3: every account route needs a person's sign-in and an allowed origin, except the confirm route, which needs the token from the email.

## Out of scope

Password rules, which the sign-in service owns.
