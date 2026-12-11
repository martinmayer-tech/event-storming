# Design - 0000021-branch-reset-push

## Feature
- Problem: `branch-reset.mjs` fails when the cleanup job deletes the remote branch between the `ls-remote` check and the lease push.
- Adoption mode: standard-iterative (signal: archive of 0000020 exists)
- Feature ID: 0000021-branch-reset-push
- Discovery: see `plan/current/discovery.md`
- Version: 0.13.1 (no product change). Pack manifest 0.18.1.

## Product Layer
- User stories:
  - US-001: As the agent, I reset the push branch after each merge with one script call, so that no merge needs a manual push.
- Acceptance criteria confirmed: 3
  - AC-1: if the remote branch disappears after the check, the lease push fails, and the script pushes with `-u` and prints `branch-reset: upstream`.
  - AC-2: if the lease push fails while the remote branch still exists, the script exits 2 as before.
  - AC-3: the pack suite passes in this project, and CI runs it on every PR.
- Constraints: ADR-0004, ADR-0031
- Integrations: the `cleanup-branch` job in `.github/workflows/ravintio.yml`

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: the script keeps `--force-with-lease`. It never force-pushes over a branch that changed.
- Data privacy: no regulated data
- Observability: the script prints which path ran
- Cost boundary: not constrained

## Engineering Layer
- Stack: Node.js scripts, `node:test`
- Components: `ravintio-north-star` pack scripts
- Data ownership: no change
- Deployment: no change
- API versioning: not applicable

## Component Paths
- ravintio-north-star/
- docs/
- .github/workflows/
- plan/_archive/

## Scope
- In: a fallback in `branch-reset.mjs`, a race test, and the pack docs
- In, by the human's decision: 3 pack tests skip outside the pack's source repo. 2 archived logs gain their `Merged:` line. CI runs the pack suite on every PR again (ADR-0005 revision)
- Out: the cleanup job, the merge step
- Deferred: none

## Assumptions
- Only the cleanup job deletes the branch. Impact if wrong: the fallback still covers any deletion.

## Risks
- The fallback could push over a branch that someone recreated: likelihood low, impact low. The script re-checks with `ls-remote` and pushes with `-u` only when the branch is missing.

## Dependencies
- Upstream: PR #19
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - branch-reset-race | ravintio-implement | One script change with a node:test case |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 12:13 AM UTC
