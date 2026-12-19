# Design - 0000138-nginx-upgrade

## Feature
- Problem: the page image runs an nginx branch that gets no security fixes.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000138-nginx-upgrade
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.36. The product 0.24.90.

## Product Layer
- User stories:
  - US-001: As an operator, I want the page served by a supported nginx, so that I get its security fixes.
- Acceptance criteria confirmed: 1. The page image runs nginx 1.30.9.
- Constraints: the port, the routes, and the build arguments stay the same.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: moves the page server to a supported branch
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: nginx
- Components:
  - canvas-web: the base image of the page.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/

## Scope
- In: the base image, its test, and the docs
- Out: An nginx process without root, and response headers, which 0000139 covers
- Deferred: none

## Assumptions
- The stable branch suits a static page better than mainline. Impact if wrong: A fix can reach mainline first, and the operator then raises the version.

## Risks
- The new image serves a path in another way: likelihood low, impact medium. Mitigation: A probe reads the page, an asset, and a deep link from the built image

## Dependencies
- Upstream: ADR-0003
- Downstream: none
- Approved dependencies: `nginx:1.30.9-alpine` in place of `nginx:1.27-alpine`

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - nginx-upgrade | ravintio-implement | one image with a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 10:37 p.m. UTC
