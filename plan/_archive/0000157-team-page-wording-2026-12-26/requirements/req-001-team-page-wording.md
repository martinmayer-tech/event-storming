# REQ-001: Team page wording

The human found two problems on the live server on 2026-12-26. The page told an Owner that "Keycloak sent them an email". The email to a new person read as an account update, not an invitation.

## Acceptance criteria

- AC-1: no text on the team page names Keycloak. A test reads every string in `TeamPage.tsx`.
- AC-2: the team page calls the email to a new person an invitation. That covers the add message, the failure message, and the **Resend invitation** button.

## Out of scope

The text of the email itself. Keycloak writes it, and the human asked for the page wording first.
