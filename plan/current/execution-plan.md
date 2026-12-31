# Execution Plan - The guides give the real DNS records

**Feature:** 0000227-dns-cname-guide
**Version:** no version change
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | none |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-dns-records.md](requirements/req-001-dns-records.md) | The guides give one `A` record and five `CNAME` records |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Docs | The prose check passes on each changed file | exit 0 | `prose-check.mjs check` |

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Guide text changes | none found | U1 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/server/README.md` | ae1e2f0d | U1 |
| `plan/north-star-report.md` | ae1e2f0d | U1 |
| `docs/adr/0227-rebuild-time-target.md` | ae1e2f0d | U1 |
| `docs/adr/0230-dns-records.md` | new | U2 |
| `docs/decisions-index.md` | ae1e2f0d | U2 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | the guide, the report, ADR-0227 | 1 | none | none |
| U2 | none | `docs/adr/0230-dns-records.md`, `docs/decisions-index.md` | 1 | none | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | The live records are as the human states | The guide differs from the live setup |

## Open Questions

None.
