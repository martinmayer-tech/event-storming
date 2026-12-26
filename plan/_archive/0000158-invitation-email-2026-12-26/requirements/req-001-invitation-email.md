# REQ-001: Invitation email

The human's first set-up email on the live server read "Update Your Account" and landed in spam. The human asked for an invitation instead.

## Acceptance criteria

- AC-1: a new person gets "Your invitation to EventStorming". It names no administrator and lists no actions.
- AC-2: a person whose address changes gets "Confirm your email address for EventStorming", not the invitation.
- AC-3: the local realm, the server realm, and an existing server realm all use the EventStorming email theme.
