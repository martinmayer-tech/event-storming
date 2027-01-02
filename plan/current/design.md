# Design - 0000245-rich-text

## Feature
- Problem: item text is plain, and nothing from outside the board lands on it. Nobody can paste an image, a file, a web page, or a list of notes, or lay out a table. Agents can't either.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000245-rich-text, with 0000246, 0000247, 0000248, and 0000249 in the same run
- Version: 0.69.0 (minor, from 0.68.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories: US-001 to US-006 in `plan/current/feature-brief.md`.
- Acceptance criteria confirmed: 8
- Constraints: EventStorming stickies and flows keep working. No destructive schema change. Each feature works on a phone and in every supported browser. The phone rail gains no height (0000267).
- Integrations: outbound HTTP from the sync server to public web pages, for link previews only.

## Architecture Layer
- Latency target: a new item reaches a second page within the live sync time of a sticky. A link preview answers within 6 seconds or falls back to the bare address.
- Performance target: formatted text parses only when its text changes. A search over 20,000 stickies stays under 50 milliseconds. A table of 50 by 20 cells draws in under 50 milliseconds. The performance gate stays green.
- Availability target: as today.
- Scalability target: a file holds at most 10 MB. A canvas holds at most 500 files and 200 MB of them. A table holds at most 50 rows, 20 columns, and 20,000 code points.
- Security:
  - OIDC people and scoped agent tokens as today. Editors and owners upload and add items. Viewers read them.
  - The server checks each file's real type from its bytes and strips image metadata. It serves every file with `nosniff` and a sandbox policy, and never as HTML.
  - The link fetcher refuses private, loopback, and link-local addresses before each connection and after each redirect. It caps size and time, and keeps text only.
  - Formatted text draws through PixiJS tagged runs on a 2D canvas, so no markup reaches the DOM.
- Data privacy: files and previews are board content, internal. The server logs no file name, address, or content.
- Observability: the server logs a refused upload or preview with its reason code only.
- Cost boundary: not constrained. Files sit in the existing database.

## Engineering Layer
- Stack: TypeScript, React with Vite, PixiJS 8, Yjs with Hocuspocus, PostgreSQL, Vitest, Playwright.
- Components:
  - board-model: the markup parser, the `image`, `file`, `link`, and `table` item types, table edits, the line grid, search sources, and the board image.
  - sync-server: the file store and migration, the upload and download routes, the file type checks, the link fetcher and route, and the line route.
  - agent-mcp: the upload, link, table cell, and line tools, and the new types on the item tools.
  - canvas-web: formatted text, the format bar, paste and drop, the new rail tools, images, file download, link cards, and table editing.
  - e2e: the browser spec.
- Data ownership: board-model owns the `items` Yjs root. sync-server owns the new `canvas_files` table.
- Deployment: one additive migration. No new service, setting, or volume. The server deploys before the page.
- API versioning: additive fields and routes under `/api/v1`.

## Design decisions
- Rich text is a Markdown subset in the existing `text` fields: bold, italic, bullet and numbered lists, and links. Agents write it as they write Markdown. Search and exports read the plain words (ADR-0251).
- Items draw the styles as PixiJS tagged runs. EventStorming stickies draw them when the text fits, and plain words when it shrinks (ADR-0251).
- Files live in PostgreSQL in `canvas_files`, keyed by canvas, so `pg_dump` backs them up and the rebuild restores them. Limits are 10 MB a file, 500 files, and 200 MB a canvas (ADR-0252).
- The server sniffs PNG, JPEG, GIF, and WebP from magic bytes, and refuses an image upload of another type. Image metadata goes, apart from the JPEG orientation. The server stores any other file and serves it only as an attachment (ADR-0252).
- An `image` item holds its file id and name. A `file` item holds its file id, name, and size. The page fetches bytes with the bearer token and never links to the route (ADR-0252).
- Link previews run on the server through a guarded fetcher: public addresses only, a check on each hop, three redirects, 5 seconds, and 1 MB. It keeps title, description, and site name as text. It stores the preview image as a board file (ADR-0253).
- A `table` item holds `cells`, a list of rows of strings. One cell edit writes the current cells with one change, so edits to other cells survive (ADR-0254).
- A paste of two or more lines adds one plain sticky per line, in a near-square grid at the view centre, as one undo step. A single web address becomes a link card. A single other line becomes one sticky (ADR-0255).
- The rail's Draw group gains **Table**, **Upload**, and **Paste** buttons. Paste opens a field for phones, where no paste reaches the canvas. The rail stays one row on a phone.

## Component Paths
- src/board-model/
- src/sync-server/
- src/agent-mcp/
- src/canvas-web/
- src/e2e/
- deploy/server/
- docs/
- plan/
- CHANGELOG.md
- README.md
- product.yml

## Scope
- In:
  - the Markdown subset in item and sticky text, its drawing, the editor format bar, and its keys
  - image and file items, upload by paste, drop, and button, download, and server storage with type checks
  - link cards from a paste or a field, with a guarded server fetch
  - table items with cell editing, row and column controls, and agent cell writes
  - a text paste that turns lines into stickies, on desktop and through the Paste field
  - REST routes and MCP tools for each, search sources, the board image, file, and snapshots with the new types
  - the app board record
- Out:
  - headings, strikethrough, colour, and underline in text
  - images inside the board image export, which draws a framed placeholder
  - file previews beyond images, such as PDF pages
  - merged table cells and per-column widths
  - deleting a stored file when its item goes, since undo and snapshots bring items back
- Deferred: nothing deferred.

## Assumptions
- A whole-table write on each cell edit loses little - impact if wrong: two people who commit one table in one sync round lose an edit. Each edit reads the current cells first.
- PostgreSQL holds 200 MB per canvas without strain - impact if wrong: backups grow. The cap holds each canvas to 200 MB.
- Stripping JPEG segments keeps every photo readable - impact if wrong: a photo fails to decode. Tests cover each kept and dropped segment.

## Risks
- A link preview reaches an internal service. Likelihood medium, impact high. The guard checks every resolved address, pins the connection to it, and checks each redirect.
- An upload carries script that a browser runs. Likelihood low, impact high. Files serve with `nosniff`, a sandbox policy, and attachment disposition, and images must match their magic bytes.
- Large images slow the board. Likelihood medium, impact medium. The page scales each image to at most 2,048 pixels before it makes a texture.

## Dependencies
- Upstream: board-model first, then sync-server and agent-mcp, then canvas-web and e2e.
- Downstream: bundle 6 comments take links. Bundle 8 exports tables in CSV.
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - rich-text | ravintio-implement | parser, drawing, editor |
| REQ-002 - images-and-files | ravintio-implement | storage, checks, items |
| REQ-003 - link-previews | ravintio-implement | guarded fetch, card |
| REQ-004 - tables | ravintio-implement | table type and editing |
| REQ-005 - paste-lines | ravintio-implement | paste and grid |
| REQ-006 - agent-api | ravintio-implement | REST and MCP |

## Repo Instructions
None

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 02 Jan 2027 @ 11:29 AM UTC
