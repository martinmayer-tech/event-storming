# REQ-001: board-model plans a PDF poster from the shared renderer

Tests label it ADR-0208 in `poster.test.ts`, and 0000195 REQ-003 in the app.

## Acceptance criteria

- AC-1: one poster sheet takes A0 to A3 and fits the area inside a 10 mm margin.
- AC-2: tiled pages take A4 or Letter at 50, 75, or 100 percent, and neighbouring pages share a 10 mm strip.
- AC-3: each tile holds crop marks and a cut line that names the page it lays over. Its footer gives its row, column, and page number.
- AC-4: a cover holds the board name, the format, the date, a legend of the kinds in use, and a page map.
- AC-5: the planner refuses a poster past 100 pages and warns when sticky text prints under 2 mm.
- AC-6: each page draws from the shared renderer of ADR-0203 in Inter, measured with the Inter font file.
