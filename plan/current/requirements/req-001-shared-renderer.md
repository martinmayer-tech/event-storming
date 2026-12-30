# REQ-001: One shared board renderer

## Acceptance criteria

- AC-1: board-model renders a board as SVG from its stickies, lanes, frames, and connectors, with no browser or server code.
- AC-2: the SVG draws each sticky with its kind's shape, colour, kind line, and fitted text. A hotspot or opportunity turns its text with its diamond.
- AC-3: each pivotal event draws a dashed dark grey line through the whole image. Lanes, frames, connectors, shadows, and the workshop marks match the scene.
- AC-4: the area is the whole board, one frame, one lane, chosen stickies, or a rectangle. Scale and background follow the options.
- AC-5: options include or leave out lanes, frames, connectors, pivotal lines, author names, and the grid.
- AC-6: the SVG holds the board name and the export time, and a PNG writer adds both as text chunks.
