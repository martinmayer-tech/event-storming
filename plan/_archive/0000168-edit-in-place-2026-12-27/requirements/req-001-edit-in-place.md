# REQ-001: People edit a sticky on the board

A new sticky opens its edit form in the Stickies panel, away from the sticky. The approved design, `Main.dc.html`, has people type on the sticky, with an edit menu and a key hint beside it.

## Acceptance criteria

- AC-1: a press on a sticky selects it. A press on empty board clears the selection.
- AC-2: a double-click on a sticky, or Enter on the Canvas view with a sticky selected, opens its text for editing on the sticky.
- AC-3: a new sticky from the rail, a drop, a double-click, or the empty board opens straight into editing on the board.
- AC-4: Escape, or focus that leaves the text, writes the text through Yjs and ends editing.
- AC-5: Tab adds the next sticky to the right, Shift+Tab to the left, and Enter below, in the same kind, each open for editing.
- AC-6: an edit menu floats above the selected sticky and follows it. It changes the kind, duplicates the sticky, and deletes it.
- AC-7: a key hint floats below the sticky while its text is open.
- AC-8: a viewer can't select or edit a sticky on the board.
- AC-9: the Stickies panel, its edit form, and the keyboard paths keep working. Without PixiJS, a new sticky still opens the edit form.

## Out of scope

Selecting more than one sticky, and text with line breaks.
