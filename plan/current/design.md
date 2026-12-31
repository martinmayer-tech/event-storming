# Design - 0000227-dns-cname-guide

## Feature
- Problem: the guides ask for six `A` records, but the live domain has one `A` record and five `CNAME` records.
- Adoption mode: standard-iterative
- Track: light
- Feature ID: 0000227-dns-cname-guide
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As the person who runs the server, I want the guides to give the real DNS records, so that a rebuild stays small.
- Acceptance criteria confirmed: 3
- Constraints: no Terraform change.
- Integrations: none

## Architecture Layer
- Latency target: not constrained
- Availability target: the 60-minute rebuild target of ADR-0227 stays
- Scalability target: not applicable
- Security: no change to auth or data
- Data privacy: no regulated data
- Observability: standard defaults
- Cost boundary: not constrained

## Engineering Layer
- Stack: Markdown guides
- Components: none
- Data ownership: none
- Deployment: none
- API versioning: not applicable

## Component Paths
- deploy/server/
- docs/
- plan/

## Scope
- In: the server guide, the report's human step, and ADR-0227.
- Out: `deploy/aws/` and `deploy/ovh/`.
- Deferred: Terraform that makes `CNAME` records.

## Assumptions
- The live records are as the human states - impact if wrong: the guide describes a different setup from the live one.

## Risks
- Terraform users hold six `A` records. Likelihood medium, impact medium. The rebuild step names that case.

## Dependencies
- Upstream: none
- Downstream: none
- Approved dependencies: none

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - dns-records | ravintio-orchestrator (light run) | docs fix |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 31 Dec 2026 @ 11:18 AM UTC
