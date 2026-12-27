# REQ-001: Right-drag pan and the aggregate octagon

The human asked to move around the board as in Miro. A drag with the right mouse button pans the board, even when it starts over a sticky. The human also asked for an aggregate that no longer looks like the actor.

## Acceptance criteria

- AC-1: a drag with the right or the middle mouse button pans the board. It pans anywhere on the board, over a sticky too, for editors and viewers.
- AC-2: the browser menu doesn't open on the board canvas. A middle-button press doesn't start the browser's autoscroll.
- AC-3: a left drag on empty canvas still pans, and a left drag on a sticky still moves the sticky.
- AC-4: the aggregate keeps its 220 by 160 box and cuts each corner straight at 45 degrees, by 28 px. Its labels clear the cuts.
- AC-5: the aggregate fill is teal `#2ec4b6`, and its text keeps a contrast of at least 4.5:1.

## Out of scope

A custom right-click menu. Touch and pen input keep their current behaviour.
