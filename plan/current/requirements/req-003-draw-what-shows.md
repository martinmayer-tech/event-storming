# REQ-003: The scene draws only what shows

The human's rule: draw effects only on visible elements.

## Acceptance criteria

- AC-1: a sticky's shape appears on its first show, and its labels and note marker on its first show at a scale with labels. Shadows come only for shown stickies.
- AC-2: each kind shares one shape path, and each sticky takes presses through one rectangle with no child hit tests.
- AC-3: a cull covers 400 px past the view, and runs again only once the view leaves that reach or after a large zoom in. Pointer and wheel input apply the cull, grid, labels, and readout once a frame.
- AC-4: the dot grid moves by a transform, and only a zoom repaints it.
- AC-5: a software renderer draws without antialiasing, and pages load as their own chunks.
