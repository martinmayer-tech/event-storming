# Design - 0000230-touch-pan

## Feature
- Problem: on a touch screen, each finger acts alone like a mouse. Two fingers draw two marquees for an editor. For a viewer they fight each other. Nobody can pan or zoom the board on a phone.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: light
- Feature ID: 0000230-touch-pan
- Version: 0.64.0 (minor, from 0.63.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As a person on a phone, I want two fingers to move and zoom the board, so that I reach any part.
  - US-002: As a person on a phone, I want one finger to work as before, so that my habits still hold. A lifted finger ends the gesture with no jump.
- Constraints: mouse, pen, wheel, trackpad pinch, and keyboard input stay as they are.
- Integrations: none

## Architecture Layer
- Latency target: a two-finger move redraws within the frame, with the cull deferred to the next frame as for the wheel (ADR-0186). The performance gate holds.
- Availability target: not constrained
- Scalability target: not constrained
- Security: no change. The gesture reads only pointer positions.
- Data privacy: none. The gesture writes nothing.
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React with Vite, PixiJS 8, Vitest, Playwright.
- Components: canvas-web only.
- Data ownership: no data. The view is local to the page.
- Deployment: no change. The next update of the live server carries it.
- API versioning: none

## Design decisions
- A new pure module `touchGesture.ts` tracks touch pointers (ADR-0236). Each two-finger step pans by the midpoint's move. It zooms about the new midpoint by the change in distance.
- `listenForPan` listens for touch pointers on the window in the capture phase. It sees each finger before PixiJS and before a sticky stops the event.
- The second finger cancels what the first started. A marquee hides and selects nothing. A sticky or frame drag puts its items back, writes nothing, and ends the hold. A lane or frame resize or move goes back. The selection returns to what it was before the first finger.
- While the gesture runs, the stage, sticky, frame, and lane presses and moves do nothing for touch.
- The gesture lasts until every finger lifts. With one finger left, the board stays still. A second finger again starts a new gesture from the fingers' current positions, so the view never jumps.
- Each step runs `zoomAt(panBy(view, dx, dy), midpoint, factor)` through `setView` with `defer`. The zoom keeps `MIN_SCALE` and `MAX_SCALE`.

## Component Paths
- src/canvas-web/
- src/e2e/
- docs/
- plan/
- README.md
- CHANGELOG.md
- product.yml

## Scope
- In: two-finger pan and pinch zoom, and the cancel of a one-finger marquee or drag. Unit tests and a Chromium touch spec check both, on a desktop and a phone viewport.
- Out: touch gestures on panels and the minimap, a long-press menu, and inertia after a fling.
- Deferred: nothing deferred.

## Assumptions
- Chromium turns CDP touch events into `touch` pointer events - impact if wrong: the spec needs another input route. The spec itself checks it.

## Risks
- A phone that sends `pointercancel` mid-gesture could leave a finger counted. Likelihood low, impact low. The gesture treats `pointercancel` as a lift.
- Restoring the selection after a first finger announces the count again for a screen reader. Likelihood medium, impact low. It matches what a marquee says.

## Dependencies
- Upstream: none
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - two-finger-gesture | ravintio-orchestrator (light run) | one component, pointer input |
| REQ-002 - one-finger-unchanged | ravintio-orchestrator (light run) | one component, pointer input |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 01 Jan 2027 @ 02:46 PM UTC
