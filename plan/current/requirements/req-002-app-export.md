# REQ-002: Export image in the app

## Acceptance criteria

- AC-1: the board menu offers **Export image**, which opens a dialog with format, area, scale, background, and include choices.
- AC-2: the dialog exports PNG or SVG of the whole board, a frame, a lane, the selection, or the current view.
- AC-3: the PNG renders in strips, so a large board stays responsive. A picture over the pixel cap shows a clear message and exports nothing.
- AC-4: the sticky styles and the text fit rule live in board-model, and the scene draws with the same copy.
- AC-5: the dialog passes axe and keyboard checks, and Escape closes it.
