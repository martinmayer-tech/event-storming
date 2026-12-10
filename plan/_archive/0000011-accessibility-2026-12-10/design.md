# Design - 0000011-accessibility

## Feature
- Problem: the north star asks for keyboard tests of every canvas action and zero serious or critical axe-core issues. It also asks for a cue beyond colour for each kind. Pan and sticky nudge have no keyboard path, panels ignore Escape, and five kinds share a shape.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000010, 0000014, and 0000016)
- Feature ID: 0000011-accessibility
- Discovery: see `plan/current/discovery.md`
- Version: 0.11.0 (minor bump from 0.10.0, additive browser behaviour)

## Product Layer
- User stories:
  - US-001: As a keyboard user, I pan and zoom the canvas view with keys, so that I reach every part of the map
  - US-002: As a keyboard user, I move a sticky with the arrow keys, so that I arrange the map without a mouse
  - US-003: As a keyboard user, I open a panel and land inside it, and Escape closes it and returns me to its toggle
  - US-004: As a person who cannot tell the colours apart, I tell each sticky kind by its shape at any zoom
  - US-005: As a maintainer, I run axe-core and keyboard tests in Playwright on every pull request, so that a regression fails CI
- Acceptance criteria confirmed: 5 stories at brief level. P1 expands each story.
- Constraints: ADR-0002, ADR-0006, ADR-0008, ADR-0009
- Integrations: the Yjs protocol only

## Architecture Layer
- Latency target: a keyboard move reaches another browser with p95 below 200 ms on a local run.
- Availability target: no change.
- Scalability target: the outline shapes keep the CI frame time within 10% of the stored baseline at 2,000 stickies.
- Security:
  - A keyboard move uses the same write path and role check as a drag. A viewer gets no **Move** control.
  - The live region reads only the sticky kind, text, and position. It never reads a note.
  - The new library runs in tests only.
  - Data classification: internal.
- Data privacy: no new personal data.
- Observability: no change.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript on Node 22, Yjs 13.6, React 19, PixiJS 8 / Vitest, Playwright, `@axe-core/playwright` 4.14.1 / GitHub Actions
- Build target: docker
- Components:
  - canvas-web view: a focusable region around the Pixi canvas, named "Canvas view". The canvas element stays `aria-hidden`. Arrow keys pan by 50 screen pixels, or 200 with Shift. Plus, minus, and zero zoom in, zoom out, and reset, as the zoom buttons do.
  - canvas-web move: a **Move** button per sticky in the **Stickies** list for editors. With it pressed, arrow keys nudge the sticky by 10 canvas pixels, or 50 with Shift. Enter or Escape ends the move. A polite live region reads the new position.
  - canvas-web panels: Share, History, and Pain points move focus to the panel heading on open. Escape closes the panel and returns focus to its toggle. Escape in the edit form acts as **Cancel**.
  - canvas-web shapes: each kind gets one outline in `STICKY_STYLES`. No two kinds share an outline and size. The scene draws the outline at every zoom, and the legend draws it beside each name.
  - e2e: `a11y.spec.ts` runs axe-core over each page state. `keyboard.spec.ts` drives every canvas action by keyboard in two browsers.
- Outline shapes:
  - Domain event: rectangle
  - Command: rectangle with a right arrow point
  - Read model: rectangle with both top corners cut
  - Policy: wide rectangle with rounded corners
  - External system: wide rectangle with both side edges pointed, a hexagon
  - Actor, aggregate, and hotspot keep their own size, and hotspot keeps its diamond turn
- Dependency order: canvas-web, then e2e.
- Data ownership: sync-server owns the canvas document. No schema or SQL change.
- Deployment: no change.
- API versioning: no API change.

## Component Paths
- src/canvas-web/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In:
  - Keyboard pan and zoom on a focusable canvas view
  - Keyboard sticky move from the **Stickies** list, with a live region
  - Panel focus on open, and Escape to close with focus back on the toggle
  - One outline shape per sticky kind at every zoom, and in the legend
  - axe-core and keyboard specs in Playwright
- Out: the Keycloak sign-in page, screen reader support inside the Pixi canvas, and custom key bindings
- Deferred: none

## Assumptions
- Arrow keys on the focused canvas view clash with no browser key - impact if wrong: a later row moves pan to other keys
- An outline shape counts as a cue beyond colour under WCAG 1.4.1 - impact if wrong: a later row adds a glyph per kind

## Risks
- The outline polygons raise the CI frame time: likelihood low, impact medium. Mitigation: the shapes draw as one Graphics path each, as the rectangles do. P3 compares frame time against `main`.
- A keyboard move sends one Yjs write per key press: likelihood medium, impact low. Mitigation: each press writes one small update, as a drag frame does.
- MPL-2.0 licence on `@axe-core/playwright`: likelihood low, impact low. Mitigation: the library runs in tests only and the repo changes none of its files.

## Dependencies
- Upstream: rows 0000001 to 0000010
- Downstream: none. This is the last planned row.
- Approved dependencies: `@axe-core/playwright` 4.14.1, development only, in `src/e2e`

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - keyboard-view | ravintio-implement | Focusable view and key handling over the viewport |
| REQ-002 - keyboard-move | ravintio-implement | Move control, nudge writes, and a live region |
| REQ-003 - panel-focus | ravintio-implement | Focus moves and Escape handling |
| REQ-004 - kind-shapes | ravintio-implement | Style table outlines and scene drawing |
| REQ-005 - automated-checks | ravintio-implement | axe-core and keyboard Playwright specs |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 07:19 PM UTC
