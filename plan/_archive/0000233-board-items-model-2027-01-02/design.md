# Design - 0000233-board-items-model

## Feature
- Problem: the board holds only EventStorming stickies and structure, so a team can't draw, sketch shapes, or write free notes in any colour.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000233-board-items-model, with 0000234, 0000235, and 0000236 in the same run
- Version: 0.66.0 (minor, from 0.65.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories: US-001 to US-006 in `plan/current/feature-brief.md`.
- Acceptance criteria confirmed: 5
- Constraints: EventStorming notation stays first class. No destructive schema change. Each tool works on a phone and in every supported browser.
- Integrations: none new

## Architecture Layer
- Latency target: an item change reaches a second page within the live sync time of a sticky.
- Availability target: as today.
- Scalability target: 20,000 items on one canvas. A stroke holds at most 1,000 points.
- Security: OIDC people and scoped agent tokens as today. Editors and owners change items. Viewers read them. The sync server checks every item entry.
- Data privacy: item text is board content, internal. No new personal data.
- Observability: the update check logs a refused item rule as it logs any refusal.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React with Vite, PixiJS 8, Yjs with Hocuspocus, Vitest, Playwright.
- Components:
  - board-model: the item model, its checks, the REST body parsers, the file list, the snapshot copy, and the image drawing.
  - sync-server: the item roots in the update check and the REST routes.
  - agent-mcp: the item tools.
  - canvas-web: the item layer, the draw tools, the text editor, and the item toolbar.
  - e2e: the browser specs.
- Data ownership: board-model owns the `items` Yjs root. Only its functions write an item.
- Deployment: as today. No new service.
- API versioning: additive routes under `/api/v1`.

## Design decisions
- Items live in one Yjs root, `items`, keyed by UUID (ADR-0240). Each entry is a flat map with a `type`: `shape`, `stroke`, `text`, or `sticky`.
- Every item holds `x`, `y`, `width`, `height`, `z`, `color`, and `createdAt`. Each type adds its own fields. One table of field rules per type drives the check, the parsers, and the file reader.
- A later type adds a row to that table. A later field adds an optional rule. Connectors, tags, comments, images, tables, and rich text build on the item id and the type table (ADR-0240).
- Colours come from a named palette of 12 entries (ADR-0241).
- Shapes: rectangle, rounded, circle, diamond, triangle, hexagon, star, and arrow, each with centred text (ADR-0241).
- Strokes store points relative to the item corner, simplified and rounded before the write. Pen and highlighter differ in width and alpha. The eraser deletes whole strokes it touches (ADR-0242).
- A plain sticky is an item of type `sticky`, not a sticky kind. EventStorming reports, votes, and the legend stay as they are (ADR-0241).
- Free text is an item of type `text` with a font size. The `label` kind stays for board structure.
- The page reaches items through a capture-phase pointer listener with its own hit test, so the PixiJS sticky paths stay as they are. A second finger ends a stroke in progress and pans as ADR-0236 built (ADR-0242).
- The page undo manager tracks the `items` root. A `locked` flag stops moves, edits, and erases on the page until someone unlocks the item.

## Component Paths
- src/board-model/
- src/sync-server/
- src/agent-mcp/
- src/canvas-web/
- src/e2e/
- docs/
- plan/
- CHANGELOG.md
- product.yml

## Scope
- In:
  - the item model, its checks, REST routes, and MCP tools
  - items in the canvas file, snapshots, and the board image
  - the shape tool, the pen, the highlighter, and the eraser
  - free text, plain stickies, undo, and the lock flag
  - the app board record
- Out: connectors between items, rotation, grouping, and rich text, which later bundles of ADR-0237 cover.
- Deferred: votes and reactions on plain stickies (blocked until comments and tags reach items in bundles 4 and 6).

## Assumptions
- The sync server carries a stroke of 1,000 points in one update with no trouble - impact if wrong: long strokes fail. A unit test writes one.
- A window capture listener sees a pointer before PixiJS in every browser - impact if wrong: a sticky takes the press. The browser specs check it.

## Risks
- Many strokes slow the scene. Likelihood medium, impact medium. Items cull by view and redraw only on change. The performance gate runs.
- A large stroke bloats the document. Likelihood medium, impact low. The point cap and simplification bound it.
- Pen presses on a phone scroll the page. Likelihood low, impact medium. The canvas keeps `touch-action: none`.

## Dependencies
- Upstream: board-model first, then sync-server and agent-mcp, then canvas-web and e2e.
- Downstream: bundles 3 to 9 of ADR-0237.
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - item-model | ravintio-implement | model and checks |
| REQ-002 - item-api | ravintio-implement | REST and MCP |
| REQ-003 - shape-library | ravintio-implement | scene and toolbar |
| REQ-004 - pen-highlighter-eraser | ravintio-implement | scene and tools |
| REQ-005 - text-and-plain-stickies | ravintio-implement | scene and editor |
| REQ-006 - items-everywhere | ravintio-implement | file, snapshot, image, undo |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 02 Jan 2027 @ 07:02 AM UTC
