# Execution Plan - Private security reports

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000145-security-policy
**Version:** 0.24.97
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-security-policy.md](requirements/req-001-security-policy.md) | Reports and open weaknesses stay private until a fix merges. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Private route for reports | on | gh api |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `c3ce9a5`.

| File | Commit read | Unit |
|------|-------------|------|
| `SECURITY.md` | new | U1 |
| `README.md` | 2141b19 | U1 |
| `src/e2e/repo/security-policy.test.ts` | new | U1 |
| `src/e2e/component.yml` | 2141b19 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Private security reports (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `SECURITY.md`, `README.md`, `src/e2e/repo/security-policy.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Maintainers read the policy before they file a weakness. See A-001 in the risk register.
