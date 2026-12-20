# Design - 0000149-aws-terraform

## Feature
- Problem: a person must create the server and its firewall by hand.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000149-aws-terraform
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.19. The product 0.24.101.

## Product Layer
- User stories:
  - US-001: As a person who deploys the app, I want to create the server from code, so that I get the right firewall each time.
- Acceptance criteria confirmed: 3. One command creates a server that suits the app.
- Constraints: no AWS account takes part, and only the human applies the files.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: a firewall with SSH for one range, and no secret in the state
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: Terraform
- Build target: node
- Components:
  - e2e: the test that compares the firewall with the Compose files.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/aws/
- src/e2e/deploy/
- .github/workflows/ci.yml
- README.md

## Scope
- In: the Terraform files, their tests, the guide, and a CI job
- Out: An AWS account, a domain, and any command that creates a real server
- Deferred: none

## Assumptions
- Lightsail in London offers the bundle `medium_3_0` and the image `ubuntu_24_04`. Impact if wrong: `terraform apply` stops with an error before it creates the server.

## Risks
- A change replaces the server and deletes its canvases: likelihood low, impact high. Mitigation: Terraform ignores such changes, and the guide says to read the plan
- A person commits the state or the values: likelihood low, impact medium. Mitigation: Git ignores both, and neither holds a secret

## Dependencies
- Upstream: ADR-0165
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - aws-terraform | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 10:35 a.m. UTC
