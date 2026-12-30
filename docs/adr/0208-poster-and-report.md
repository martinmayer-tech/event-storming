---
title: "ADR 0208: PDF posters and the wrap-up report"
summary: "The app prints a board as a PDF poster from the shared renderer, and board-model builds one wrap-up report that the app, the REST API, and an MCP tool share."
status: "accepted"
component: "board-model"
version: "0.1.0"
---
# ADR-0208 - PDF posters and the wrap-up report

**Decided by:** agent. The human set the twentieth goal on 2026-12-30: clear the full backlog. The agent chose the design.
**Date:** 2026-12-30

## Context

Teams pin a finished board on a wall and hand a summary to the people who follow up. The board saved as JSON or as one image. A large board does not fit on office paper, and a picture carries no list of open questions. Agents wanted the same summary to draft follow-up work. ADR-0203 already draws the board as an SVG file with no DOM, in Node and in the browser.

## Decision

### The poster

- `@event-storming/board-model/image` plans the poster and writes each page as an SVG in millimetres. Each page draws the board through the shared renderer, a clip, and a transform.
- One poster sheet takes A0, A1, A2, or A3. It scales the area to fit inside a 10 mm margin.
- Tiled pages take A4 or Letter at 50, 75, or 100 percent of the screen size. Neighbouring pages share a 10 mm strip. Each tile holds crop marks and a cut line with "Cut here and lay over page N". Its footer gives its row, column, and page number.
- A cover page holds the board name, the format, the date, a legend of the kinds in use, and an overview with the page map.
- The planner refuses a poster past 100 pages. It warns when sticky text would print under 2 mm high.
- A new `within` option draws only what reaches into a tile, while lanes and pivotal lines still span the area. A new `shadows: false` option leaves the shadows out, since the PDF writer ignores blur filters.

### The PDF in the app

- **Export PDF** in the board menu opens a dialog. It offers the layout, the paper, the orientation, the print size, the area, the parts, and the cover. It shows the page count and the printed text height before the export.
- The app writes the PDF in the browser with `jspdf` and `svg2pdf.js`. It loads both only when a person exports, so the board page does not grow.
- The PDF embeds Inter with a ToUnicode map, so its text stays real text that a reader can search and copy. The poster measures text with the Inter font file, so fitted text matches the embedded font. The font reader moves from sync-server into board-model, and the server image reads the same copy.

### The report

- `buildBoardReport` in board-model reads the board document. The app, the REST API, and the MCP tool all call it, so the three give the same report.
- The Markdown report opens with the wrap-up check and the format guide. The timeline per lane and the stretches between pivotal events follow. Then come the hotspots, the opportunities, the vote results, the reactions, and the glossary.
- Each hotspot and opportunity names its event. A connector to an event wins, then an event link, then the nearest event in the same lane.
- Vote results show only after the reveal, and reactions hide while the facilitator hides them, as on the board.
- The CSV holds one row per sticky. A cell that a spreadsheet would read as a formula gets a leading apostrophe. The Markdown escapes sticky text, so a sticky can't add a heading or a link.
- **Export report** in the board menu saves the Markdown with a PNG of the board inside it. It can also save the CSV with a byte order mark for spreadsheets.
- `GET /api/v1/canvases/{canvasId}/report` answers the report as text to any member or token. `format` takes `markdown` or `csv`. The report has no picture, so agents get it fast.
- The MCP tool `get_board_report` calls the route and returns the report as text after a line that marks sticky text as untrusted. It cuts a report past `max_chars` at a line end, with 50,000 characters as the default.

### Dependencies

| Package | Version | Licence | Why |
|---------|---------|---------|-----|
| `jspdf` | 4.2.1 | MIT | Writes the PDF in the browser, with embedded TrueType fonts and compression |
| `svg2pdf.js` | 2.10.0 | MIT | Draws the shared renderer's SVG as PDF vectors, so the poster needs no second renderer |
| `@expo-google-fonts/inter` | 0.4.3 | MIT, and OFL-1.1 for the font files | The Inter TTF files to embed. The server already uses it (ADR-0203). |

Their own dependencies use MIT, MIT AND Zlib for `pako`, or MPL-2.0 OR Apache-2.0 for `dompurify`. jsPDF lists `canvg`, `core-js`, `dompurify`, and `html2canvas` as optional. The poster path never loads them. No licence restricts a production build.

`pnpm audit` found no high or critical advisory. It found 1 low advisory in `hono` through `@modelcontextprotocol/sdk`, and 1 moderate advisory in `minimatch` through `eslint`, a development tool. Main shows both, so this change adds none.

## Alternatives

- The browser's print dialog would need no dependency. It can't tile a board across pages with an overlap, and each browser prints differently.
- A PDF from the server would need a headless browser or a native library. Each print would cost the server far more than a read.
- `pdf-lib` writes PDFs too. It has no SVG import, so the poster would need a second renderer.
- A raster PDF of PNG tiles would need only jsPDF. Its text would not be searchable, and an A0 sheet would need a huge image.
- A report built in each place would drift, so an agent would read a different summary from the one people save.

## Consequences

- A team prints a large board on office paper or as one sheet, and each page says where it goes.
- The PDF writer adds about 490 KB of JavaScript, loaded only on export. The app also fetches the four Inter files once.
- A style change in board-model reaches the board, the images, and the poster at once.
- svg2pdf.js draws no blur, so the poster has no sticky shadows.
- An agent and a person read the same wrap-up report, with the same hidden votes and reactions.
