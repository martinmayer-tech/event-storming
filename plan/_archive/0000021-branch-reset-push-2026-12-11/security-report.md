# Security Report - Branch reset push

**Skill:** validate-and-accept
**Feature:** 0000021-branch-reset-push
**Version:** 0.13.1

> The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** ravintio-north-star, CI workflow
**Review Scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | integrity | ravintio-north-star | `ravintio-north-star/scripts/branch-reset.mjs` keeps `--force-with-lease`. It pushes with `-u` only after a second `ls-remote` finds no branch, so it never overwrites a branch that moved. | None. | mitigated |
| S-002 | informational | ci | workflow | `.github/workflows/ravintio.yml` drops the path check. The `pack-tests` job still reads the repo only and keeps `persist-credentials: false`. | None. | mitigated |
| S-003 | informational | input | ravintio-north-star | The script still refuses branch and remote names outside `[\w./-]` before any git call. | None. | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | n/a | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Lost branch work | A branch recreated between the checks | ravintio-north-star | low | low | A push with `-u` to an existing branch fails as a non-fast-forward | none |

## Recommendations

1. None before production.
