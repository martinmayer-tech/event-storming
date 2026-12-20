# Design - 0000150-azure-backup

## Feature
- Problem: one lost disk loses every canvas and every backup, and nobody learns of a stopped app.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000150-azure-backup
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.20. The product 0.24.102.

## Product Layer
- User stories:
  - US-001: As a person who runs the app, I want encrypted backups in Azure, so that I can lose the server and keep the canvases.
- Acceptance criteria confirmed: 3. Each backup reaches Azure encrypted, and silence alerts a person.
- Constraints: no Azure account takes part, and only the human applies the files.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: the server holds no secret key and no right over the account
- Data privacy: unchanged
- Observability: an outside monitor that expects a regular call
- Cost boundary: none

## Engineering Layer
- Stack: POSIX shell, rclone, age, and Terraform
- Build target: node
- Components:
  - e2e: tests of the script, the settings, and the rehearsal.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- deploy/server/
- deploy/azure-backup/
- deploy/rehearsal/
- src/e2e/deploy/
- src/e2e/rehearsal/
- .github/workflows/ci.yml
- .gitignore
- README.md
- SECURITY.md

## Scope
- In: the copy script, the Terraform files, the monitor call, their tests, and the guides
- Out: An Azure account, a monitor account, and any command that costs money
- Deferred: none

## Assumptions
- A real Azure account accepts `rclone` with the certificate as Azurite accepts its test key. Impact if wrong: The copy fails, the log names the error, and the monitor alerts.

## Risks
- A person loses the secret key: likelihood low, impact high. Mitigation: The guide asks for two copies and a test restore
- A thief on the server reaches for the copies: likelihood low, impact high. Mitigation: Azure keeps every version, and the server has no right to change that rule
- The copy stops and nobody notices: likelihood medium, impact high. Mitigation: The call to the monitor stops too

## Dependencies
- Upstream: ADR-0165
- Downstream: none
- Approved dependencies: `age` and `rclone` from Alpine. The rehearsal adds Azurite

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - azure-backup | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 01:14 p.m. UTC
