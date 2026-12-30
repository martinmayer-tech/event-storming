# Security Report - 0000195-export-pdf-poster

## Findings

None open.

## Checks

- The CSV writer defuses formulas. A cell that starts with `=`, `+`, `-`, `@`, a tab, or a carriage return gets a leading apostrophe, unless it is a plain number. A sticky can't run a formula in a spreadsheet.
- The Markdown writer escapes sticky text, names, and terms, so a sticky can't add a heading, a link, an image, or HTML to the report.
- The report route only reads the board. Any member or token may read it, as with the sticky routes, and a stranger gets 403.
- The report keeps vote results hidden until the reveal, and reactions hidden while the owner hides them, as the other routes do.
- The MCP tool puts the untrusted-data line in front of the report, and its description marks sticky text as untrusted data.
- The PDF writer runs in the browser on the board the person already holds. It sends nothing to a server.
- The poster SVG goes through `DOMParser` as XML, never into the page DOM. A test checks that each page tag has unique attributes, so the parse can't fail on a duplicate.
- `jspdf` 4.2.1 and `svg2pdf.js` 2.10.0 are MIT. jsPDF's optional `html2canvas`, `canvg`, and `dompurify` never load on the poster path.
- `pnpm audit` shows 1 low and 1 moderate advisory, both on main, and no high or critical one.

## Residual risk

- The report can be long. The route answers the whole report, and the MCP tool cuts it at 50,000 characters by default. The route keeps the per-caller rate limit of the API.

## Overall risk

Low. No critical, high, or medium finding.
