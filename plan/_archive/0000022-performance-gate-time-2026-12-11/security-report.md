# Security Report - Shorter Performance gate

**Skill:** validate-and-accept
**Feature:** 0000022-performance-gate-time
**Version:** 0.13.1

> The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** e2e, CI workflow
**Review Scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | informational | ci | workflow | `.github/workflows/ci.yml` starts Keycloak before `pnpm install`. The step runs the repo's own `docker-compose.yml`, as the later wait step did before. No new secret or permission. | None. | mitigated |
| S-002 | low | integrity | e2e | Fewer paired runs make the frame-time gate noisier (`src/e2e/perf/pairedGate.ts`). A regression must fail both the paired and stored checks, as before. | None. | accepted |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | n/a | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Missed performance regression | Ratio noise hides a rise near 10% | e2e | low | low | Per-run values print in the log for review | none |

## Recommendations

1. None before production.
