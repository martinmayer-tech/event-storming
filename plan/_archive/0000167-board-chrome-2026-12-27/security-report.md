# Security Report - 0000167-board-chrome

## Findings

None open.

## Checks

- The change adds no route and no new data. The share dialog calls the same share and token routes, with the same checks on the server.
- A drop reads only the custom type `application/x-event-storming-kind`, and checks the value against the known kinds. Dropped text, files, and links add nothing.
- A refused board shows the user menu with no canvas file, so the page exposes no export of a canvas the person can't read.
- The token secret still shows once, in a read-only field, and leaves the page on **Done**.
- React escapes every name, email, and canvas name in the dialog and the menu. Initials come from CSS `attr()`, which renders text only.
- The page keeps its content security policy. Chromium ran the board under it with no blocked request.

## Overall risk

Low. No critical, high, or medium finding.
