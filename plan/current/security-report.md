# Security Report - Same-runner frame-time gate

**Skill:** validate-and-accept
**Feature:** 0000015-same-runner-frame-time-gate
**Version:** 0.11.0

> The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** e2e, CI workflow, test realm
**Review Scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | config | CI | `.github/workflows/ci.yml:102` checks out and installs a second commit in the Performance gate job. That commit is the PR base or the previous main commit, so main already trusts its code and install scripts. | Keep `persist-credentials: false` and the `contents: read` workflow token. | mitigated |
| S-002 | low | injection | e2e | `src/e2e/perf/ci.perf.ts:95` puts a base-run error message in the report. `src/e2e/perf/report.ts:171` escapes it for Markdown, and the note stops at 200 characters. | None. | mitigated |
| S-003 | low | auth | test realm | `deploy/keycloak/eventstorming-realm.json:23` adds a loopback redirect for port 5181. Only the test realm in Docker Compose holds it. | Keep loopback redirects out of any real realm. | accepted |
| S-004 | informational | path | e2e | `src/e2e/perf/ci.config.ts:14` resolves `PERF_BASE_DIR` from the environment. Only CI and the maintainer set it, so no outside input reaches it. | None. | false-positive |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | n/a | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| A fork PR runs its own code in the base checkout | The PR edits the workflow ref | CI | low | low | `pull_request` runs with a read-only token and no secrets | none |
| A PR hides a regression by breaking the base run | The PR changes the perf hooks | e2e | low | low | The stored-baseline gate then runs alone and the report names the reason | none |

## Recommendations

1. None before production. Every finding is low or informational.
