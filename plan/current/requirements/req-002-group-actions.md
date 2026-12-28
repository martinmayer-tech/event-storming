# REQ-002: Act on the selection as a group

## Acceptance criteria

- AC-1: a drag of any selected sticky moves every selected sticky by the same offset. The drop writes all of them in one transaction.
- AC-2: a press with no drag on one sticky of a group selects that sticky alone.
- AC-3: Delete removes every selected sticky, and Duplicate copies each one a grid step down and to the right. The copies take the selection.
- AC-4: the kind picker from ADR-0188 changes the kind of every selected sticky. It reads "Mixed kinds" when the kinds differ.
- AC-5: Ctrl+Z or Cmd+Z undoes each group move, delete, duplicate, or kind change as one step. The Undo button names the step.
- AC-6: a selection bar shows the count, such as "3 selected", while the selection holds two or more stickies.
