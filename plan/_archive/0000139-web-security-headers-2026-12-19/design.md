# Design - 0000139-web-security-headers

## Feature
- Problem: a script that reaches the page can run, read the token, and send it anywhere.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000139-web-security-headers
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.37, e2e 0.24.14. The product 0.24.91.

## Product Layer
- User stories:
  - US-001: As a signed-in person, I want my browser to refuse foreign scripts and servers, so that an injected script cannot take my session.
- Acceptance criteria confirmed: 3. The page sends a Content Security Policy and three more headers.
- Constraints: sign-in, the canvas, JSON export, and voice keep working in three engines.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: limits what an injected script can do and stops framing
- Data privacy: unchanged
- Observability: the browser console names each blocked request
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: CSP, nginx, PixiJS
- Components:
  - canvas-web: a header module, the nginx configuration, the image, and the PixiJS import.
  - e2e: the browser tests run the built page with its headers.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/
- deploy/coturn/compose.production.yml
- .github/workflows/ci.yml
- docs/

## Scope
- In: the headers, the module that builds them, and the tests
- Out: HSTS, which the TLS proxy sends, and a violation report endpoint
- Deferred: none

## Assumptions
- The identity provider serves all its endpoints from the origin of its issuer. Impact if wrong: Sign-in fails for another provider, and `VITE_CONNECT_ORIGINS` then names the extra origins.

## Risks
- The policy blocks a part of the page in one browser: likelihood medium, impact high. Mitigation: The whole Playwright suite runs under the policy in three engines
- The PixiJS replacement module slows the canvas: likelihood low, impact medium. Mitigation: The performance gate compares the head with the base commit
- A provider with endpoints on other origins fails to sign in: likelihood medium, impact medium. Mitigation: `VITE_CONNECT_ORIGINS` adds origins, and the README names it

## Dependencies
- Upstream: ADR-0003, ADR-0013, ADR-0152, ADR-0154
- Downstream: none
- Approved dependencies: none

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - web-security-headers | ravintio-implement | one module with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 10:54 p.m. UTC
