# Design - 0000241-minimap-and-zoom-to-fit

## Feature
- Problem: on a large board people lose their place and can't find or sort what is on it. Fit shows stickies only, no minimap exists, and nobody can grow a mind map, search, or tag. Agents can't either.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000241-minimap-and-zoom-to-fit, with 0000242, 0000243, and 0000244 in the same run
- Version: 0.68.0 (minor, from 0.67.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories: US-001 to US-006 in `plan/current/feature-brief.md`.
- Acceptance criteria confirmed: 7
- Constraints: EventStorming stickies and flows keep working. No destructive schema change. Each feature works on a phone and in every supported browser. The phone rail gains no height (0000267).
- Integrations: none new

## Architecture Layer
- Latency target: a topic, a tag, or a layout change reaches a second page within the live sync time of a sticky.
- Performance target: the minimap redraws its content at most four times a second and draws only the view box on a pan. A search over 20,000 stickies takes under 50 milliseconds. A layout of a 200-topic map takes under 5 milliseconds. The performance gate stays green.
- Availability target: as today.
- Scalability target: 20,000 stickies and 20,000 items on one canvas, as today. An entry holds at most 10 tags of at most 32 code points.
- Security: OIDC people and scoped agent tokens as today. Editors and owners write topics and tags. Viewers search, filter, and read them. The sync server checks every new field.
- Data privacy: tags and topics are board content, internal. A search query stays in the page or the request, and no log holds it.
- Observability: the update check logs a refused tag or topic field as it logs any refusal.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React with Vite, PixiJS 8, Yjs with Hocuspocus, Vitest, Playwright.
- Components:
  - board-model: the tag rules, the topic type and tree layout, the search, and the board image with topics and item areas.
  - sync-server: the search and tag routes, and the new fields on the sticky and item routes.
  - agent-mcp: the search and tag tools, and the new fields on the sticky and item tools.
  - canvas-web: zoom to fit, the minimap, the mind map tool and keys, the search panel, the tag editor, and the tag filter.
  - e2e: the browser spec.
- Data ownership: board-model owns the `stickies` and `items` Yjs roots. Only its functions write them.
- Deployment: as today. No new service. The server deploys before the page, since an old server refuses the new fields.
- API versioning: additive fields and routes under `/api/v1`.

## Design decisions
- Zoom to fit takes the box of every sticky, item, and frame. Shift+1 fits the board and Shift+2 fits the selection (ADR-0247).
- The minimap is a 2D canvas in the corner above the zoom control. It caches the board picture and draws the view box on top. A click or drag centres the view there. A toggle in the zoom control shows or hides it, and it starts hidden below 640 pixels (ADR-0247).
- A mind map is a tree of `topic` items. A topic holds `text`, and `parent` unless it is the root. A first-level topic holds `side`. board-model lays the tree out in the writer's own transaction. Every page then draws the same map (ADR-0248).
- Tab adds a child topic and Enter a sibling. The item toolbar offers both for touch. A drag of any topic moves the whole map. Deleting a topic deletes its branch (ADR-0248).
- One search function in board-model reads a list of sources: stickies, notes, items, frames, lanes, connector labels, and tags. Bundle 6 adds comments as a source. The page, the REST route, and the MCP tool call it (ADR-0249).
- A sticky or an item holds `tags`, a list of up to 10 names. Each name takes a palette colour from its letters. A filter dims every sticky and item without the tag (ADR-0250).
- The search field and the tag filter share one Find panel. The top bar or Ctrl+F opens it, so the phone rail stays as it is.
- The board image takes item ids in its chosen area, so an agent gets a picture fitted to any selection (ADR-0247).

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
  - zoom to fit the board or the selection, with keys
  - the minimap, with its toggle
  - topic items, the mind map tool, Tab and Enter, the toolbar buttons, and the tree layout
  - search across the board, with next and previous, and a mark on the match
  - tags on stickies and items, the tag editor, and the tag filter
  - REST routes and MCP tools for search and tags, and the new fields on the sticky and item tools
  - the board image, file, and snapshots with the new fields
  - the app board record
- Out:
  - a minimap on a snapshot view
  - search and replace
  - a tag rename across the board in one step
  - a drag that moves a topic to a new parent
- Deferred: nothing deferred.

## Assumptions
- A layout of the whole map on each add stays fast enough for one press - impact if wrong: Tab lags. A unit test times a 200-topic map.
- Two people who add topics at once see an overlap until the next change - impact if wrong: a topic hides another until the next edit. The next add or edit lays the map out again.
- The live server takes the new fields only after its update - impact if wrong: an old server refuses a tag or a topic. The server deploys first.

## Risks
- Tab moves focus out of the board. Likelihood medium, impact medium. The board takes Tab only while the selection holds one topic and no field has focus.
- The minimap adds work to every pan. Likelihood medium, impact medium. It draws one cached picture and one box per frame, and the performance gate runs.
- A tag filter hides an item a person meant to move. Likelihood low, impact low. Dimmed items stay visible and selectable.

## Dependencies
- Upstream: board-model first, then sync-server and agent-mcp, then canvas-web and e2e.
- Downstream: bundle 6 adds comments as a search source. Bundle 8 exports tags in CSV.
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - zoom-to-fit | ravintio-implement | extent and keys |
| REQ-002 - minimap | ravintio-implement | canvas overlay |
| REQ-003 - mind-map | ravintio-implement | topic type, layout, tool |
| REQ-004 - search | ravintio-implement | search function and panel |
| REQ-005 - tags | ravintio-implement | tag rules, editor, filter |
| REQ-006 - agent-api | ravintio-implement | REST and MCP |

## Repo Instructions
None

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 02 Jan 2027 @ 09:41 AM UTC
