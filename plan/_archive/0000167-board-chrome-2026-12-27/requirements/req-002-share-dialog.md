# REQ-002: Share opens a dialog

The share panel opened inline in the header. The approved design, `Share.dc.html`, shows a modal dialog.

## Acceptance criteria

- AC-1: **Share** opens a modal dialog titled with the canvas name. Tab stays inside, and focus returns to **Share** on close.
- AC-2: an owner invites by email as **Editor** or **Viewer**, with a line that says what each role may do.
- AC-3: the dialog lists members with **Remove** and invites with **Cancel invite**.
- AC-4: an **AI agents** section lists tokens with their role, end date, and **Revoke**, and adds an agent.
- AC-5: a line says that a team role gives no access to boards.
- AC-6: the dialog uses the existing share and token routes.

## Out of scope

New sharing roles or routes.
