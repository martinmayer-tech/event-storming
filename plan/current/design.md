# Design - 0000126-firefox-canvas-tab-trap

## Feature
- Problem: the keyboard test reaches an earlier control only through a Tab wrap, which headless Firefox does not make.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000123)
- Feature ID: 0000126-firefox-canvas-tab-trap
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.9. The product 0.24.76.

## Product Layer
- User stories:
  - US-001: As a maintainer, I see the keyboard test pass in each engine with no expected failure.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0025, ADR-0137
- Integrations: the keyboard spec

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Playwright / GitHub Actions
- Build target: node (e2e)
- Components:
  - e2e: `tabTo` presses Shift+Tab when the target comes before the focused element in page order, and Tab otherwise. The Firefox `test.fail` goes.
  - docs: ADR-0138 corrects the finding in ADR-0137, and the quirks row states the Tab direction.
- Dependency order: the spec, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- docs/

## Scope
- In: the Tab direction in the keyboard spec, and the docs
- Out: app changes. The app holds no keyboard trap.
- Deferred: none

## Assumptions
- Every control the test reaches sits in one tab order. Impact if wrong: a control in a dialog needs its own path.

## Risks
- Shift+Tab passes a control that handles Shift+Tab itself: likelihood low, impact low. Mitigation: the test runs in each engine.

## Dependencies
- Upstream: ADR-0025, ADR-0137
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - firefox-keyboard-test-order | ravintio-implement | spec helper change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 16 Dec 2026 @ 12:29 AM UTC
