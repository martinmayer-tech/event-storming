# REQ-001: The board fills the window, with floating chrome

The board page stacked its controls in rows above a canvas of fixed height. The approved design, `Main.dc.html` and `EmptyBoard.dc.html`, floats the controls over a full-window board.

## Acceptance criteria

- AC-1: a tool rail lists the kinds of the phase. Each swatch draws the board's outline edge.
- AC-2: a rail press adds a sticky of that kind in the middle of the view and opens its edit form.
- AC-3: a swatch dragged onto the board adds that kind where it lands.
- AC-4: a double-click on empty board adds a sticky there. A double-click on a sticky adds nothing.
- AC-5: a viewer sees the legend in place of the rail and no tool that edits.
- AC-6: History, Pain points, Chat, Voice, Tutorial, and Stickies open as side panels from a dock and keep their behaviour.
- AC-7: the zoom control holds minus, plus, the level as a 100% reset, and Fit. Ctrl or Cmd with the wheel still zooms, and a right drag still pans.
- AC-8: the empty board matches `EmptyBoard.dc.html` for an editor and says the board is empty to a viewer.
- AC-9: the user menu holds Your account, Team, Export JSON, Import JSON, and Sign out.
- AC-10: the top bar holds the name and Rename, the phase switch, the link state, the people here, Share, and the menu.
- AC-11: the read model label clears its cut corner.

## Out of scope

Editing a sticky's text on the board, and sticky shadows.
