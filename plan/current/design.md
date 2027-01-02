# Design - 0000237-connector-styles

## Feature
- Problem: a connector joins only two EventStorming stickies as a straight arrow with no label. Drags never snap, and nothing lines up a selection, for people or agents.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000237-connector-styles, with 0000238, 0000239, and 0000240 in the same run
- Version: 0.67.0 (minor, from 0.66.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories: US-001 to US-006 in `plan/current/feature-brief.md`.
- Acceptance criteria confirmed: 7
- Constraints: EventStorming connectors keep working. No destructive schema change. Each feature works on a phone and in every supported browser.
- Integrations: none new

## Architecture Layer
- Latency target: a connector change reaches a second page within the live sync time of a sticky.
- Performance target: one elbow route among 60 items takes under 4 milliseconds on the CI runner. The performance gate stays green.
- Availability target: as today.
- Scalability target: 20,000 connectors on one canvas, as today. A label holds at most 120 code points.
- Security: OIDC people and scoped agent tokens as today. Editors and owners change connectors and lay out items. Viewers read them. The sync server checks every connector entry.
- Data privacy: a label is board content, internal. No new personal data.
- Observability: the update check logs a refused connector rule as it logs any refusal.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React with Vite, PixiJS 8, Yjs with Hocuspocus, Vitest, Playwright.
- Components:
  - board-model: the connector fields and checks, the router, the layout actions, and the image drawing.
  - sync-server: the connector patch route and the layout route.
  - agent-mcp: the connector and layout tools.
  - canvas-web: the connector tool and toolbar, the route drawing, snapping with guides, and the arrange menu.
  - e2e: the browser spec.
- Data ownership: board-model owns the `connectors` and `items` Yjs roots. Only its functions write them.
- Deployment: as today. No new service.
- API versioning: additive fields and routes under `/api/v1`.

## Design decisions
- A connector gains three optional fields: `style` (straight, elbow, or curved), `arrow` (end, start, both, or none), and `label`. An old connector reads as straight with a head at the end (ADR-0243).
- A connector end is a sticky or an item. Deleting an item deletes its connectors in the same step (ADR-0243).
- One function in board-model works out each route from the two end boxes and the boxes around them. The page and the board image share it. No store holds a route (ADR-0244).
- An elbow route runs A* on a grid built from the edges of the items near its ends, with a cost for each bend. It falls back to a plain elbow when no way around exists (ADR-0244).
- A drag snaps to the edges and centres of nearby stickies and items within 6 screen pixels and draws a guide. Grid snapping is a toggle. Alt turns snapping off for one drag (ADR-0245).
- Nine layout actions, align six ways, distribute two ways, and tidy, share one pure function. The page, the REST route, and the MCP tool call it (ADR-0246).
- A selection stays either stickies or items, as bundle 2 built. An agent may lay out both kinds in one call.

## Component Paths
- src/board-model/
- src/sync-server/
- src/agent-mcp/
- src/canvas-web/
- src/e2e/
- docs/
- plan/
- CHANGELOG.md
- README.md
- product.yml

## Scope
- In:
  - connector styles, arrowheads, and labels, between any two stickies or items
  - the connector tool, the connector toolbar, and connector selection on the page
  - elbow routes around items, found again on every move
  - snapping to edges, centres, and the grid, with guides
  - align, distribute, and tidy for a sticky or an item selection
  - REST routes and MCP tools for connectors and layout
  - the board image, file, and snapshots with the new fields
  - the app board record
- Out: connector colours and line dashes, connectors to lanes or frames, and a mixed sticky and item selection on the page.
- Deferred: nothing deferred.

## Assumptions
- A grid router over 60 nearby items stays fast enough to run on each drag frame - impact if wrong: drags stutter. A unit test times it, and the performance gate runs.
- The live server takes the new connector fields only after its update - impact if wrong: an old server refuses a styled connector. The server deploys first.

## Risks
- Snapping moves a sticky that a browser spec drags to an exact place. Likelihood medium, impact medium. The drag specs run locally before the push.
- Many elbow connectors slow a drag. Likelihood low, impact medium. Only elbows whose corridor meets the moving box route again.
- A label covers an item. Likelihood medium, impact low. The label sits at the middle of the route on a white pill.

## Dependencies
- Upstream: board-model first, then sync-server and agent-mcp, then canvas-web and e2e.
- Downstream: bundle 4 (mind map auto-layout) reuses the router and layout.
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - connector-model | ravintio-implement | model and checks |
| REQ-002 - connector-routes | ravintio-implement | router and drawing |
| REQ-003 - connector-page | ravintio-implement | scene, tool, and toolbar |
| REQ-004 - snapping | ravintio-implement | drag and guides |
| REQ-005 - layout | ravintio-implement | layout actions on the page |
| REQ-006 - agent-api | ravintio-implement | REST and MCP |

## Repo Instructions
None

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 02 Jan 2027 @ 08:24 AM UTC
