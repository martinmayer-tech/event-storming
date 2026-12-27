# REQ-002: The team page, the block page, and the user menu follow the design

The team page, the block page, and the user menu belong to no later row, so this row restyles them with the tokens.

## Acceptance criteria

- AC-1: the team page shows an app header with the app name and the user menu, and an intro that names the caller's role.
- AC-2: the people table shows a role badge, a state mark that differs in shape, the board count, and "(you)" on the caller's row.
- AC-3: a row with no action names the reason, such as "Only an Owner can change an Owner."
- AC-4: add, edit, remove, and ask-support open as modal dialogs over a scrim. Focus moves in, Tab stays inside, Escape closes, and focus goes back.
- AC-5: the add dialog shows a refusal and keeps what the person typed. It explains which roles the caller can give.
- AC-6: the block page and the user menu use the tokens. The user menu keeps its structure.
- AC-7: every rule of ADR-0174 to ADR-0176 stays as it was.
