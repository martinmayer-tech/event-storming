# Design - 0000123-playwright-browser-coverage

## Feature
- Problem: the end-to-end suite runs only in Chromium, so a Firefox or Safari fault can reach main unseen.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000121)
- Feature ID: 0000123-playwright-browser-coverage
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.8. The product 0.24.75.

## Product Layer
- User stories:
  - US-001: As a maintainer, I see the suite pass in Chromium, Firefox, and WebKit before a merge.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: the stack names Playwright for end-to-end tests
- Integrations: the Playwright config and the CI end-to-end job

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: the HTML report names the browser of each test
- Cost boundary: the CI end-to-end job runs about 4 minutes longer

## Engineering Layer
- Stack: TypeScript / Playwright / GitHub Actions
- Build target: node (e2e)
- Components:
  - e2e: the config adds `firefox` and `webkit` projects. The Chromium project holds the fake media flags. The two tests that need a fake microphone run in Chromium only. The offline, keyboard, and pan tests work in each engine.
  - CI: the end-to-end job installs Firefox and WebKit too.
  - docs: the e2e docs and the README state the browsers.
- Dependency order: the config and specs, then CI, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- .github/workflows/
- docs/
- README.md

## Scope
- In: the projects, the spec fixes, the CI install, and the docs
- Out: voice in Firefox and WebKit. Neither engine offers a Playwright fake microphone with the Chromium test tone.
- Deferred: none

## Assumptions
- GitHub runners reach the Playwright download hosts. Impact if wrong: the CI install fails, and the PR stays red.

## Risks
- A new engine adds flaky timing: likelihood medium, impact medium. Mitigation: CI keeps 1 retry, and a flaky test gets a roadmap row.

## Dependencies
- Upstream: ADR-0009, ADR-0036
- Downstream: none
- Approved dependencies: none new. Firefox and WebKit ship with the pinned Playwright 1.63.0.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - playwright-browser-coverage | ravintio-implement | config and spec changes with a config test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 15 Dec 2026 @ 11:55 PM UTC
