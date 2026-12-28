# REQ-001: Select many stickies on the board

## Acceptance criteria

- AC-1: a left drag on empty board draws a marquee rectangle. On release, every sticky whose box the rectangle touches joins the selection.
- AC-2: Shift with a press on a sticky adds it to the selection or takes it out. Shift with a marquee adds to the selection.
- AC-3: the right and middle buttons and the wheel still pan. A viewer's left drag still pans and selects nothing.
- AC-4: each selected sticky shows the accent edge. A change of selection redraws only the stickies that joined or left it.
- AC-5: a press on empty board with no drag clears the selection, as before.
