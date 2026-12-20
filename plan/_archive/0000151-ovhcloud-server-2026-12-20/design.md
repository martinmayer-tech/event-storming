# Design - 0000151-ovhcloud-server

## Feature
- Problem: the Terraform files create a server on AWS only, and nothing closes a server of another provider.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000151-ovhcloud-server
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.21. The product 0.24.103.

## Product Layer
- User stories:
  - US-001: As a person who runs the app, I want a safe OVHcloud server from code, so that I pay less and miss no step.
- Acceptance criteria confirmed: 3. A person gets a safe OVHcloud server from code.
- Constraints: no OVHcloud account takes part, and only the human orders and pays.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: SSH with keys only, and a firewall that denies by default
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: POSIX shell and Terraform
- Build target: node
- Components:
  - e2e: tests of the script.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/ovh/
- deploy/server/
- src/e2e/deploy/
- .github/workflows/ci.yml
- README.md

## Scope
- In: the Terraform files, the script, their tests, and the guides
- Out: An OVHcloud account, a domain, and any command that costs money
- Deferred: none

## Assumptions
- OVHcloud accepts the order codes of its public price list through Terraform. Impact if wrong: The order stops with an error, and the person orders on the website instead.

## Risks
- A person locks themselves out: likelihood low, impact high. Mitigation: The script needs a key first, and asks for a check in a second window
- A plan cancels the server: likelihood low, impact high. Mitigation: Terraform refuses to delete it and ignores changes to the order

## Dependencies
- Upstream: ADR-0165
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - ovhcloud-server | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 01:33 p.m. UTC
