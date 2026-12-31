# Security Report - Both sets of Git hooks run

**Feature:** 0000225-hooks-both-sets
**Version:** e2e 0.55.0

> It is advisory. The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** e2e, `.githooks/`
**Review Scope:** code review

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | informational | config | `.githooks/run-pack-hook.sh` | The script runs a tracked file of the repository, with the same trust as the hooks themselves. Only the hooks in `.githooks` name the hook, so no outside input picks the path. | none | accepted |
| S-002 | informational | config | `.githooks/pre-commit`, `.githooks/pre-push` | The secret scan runs first and exits on a find, so no pack hook can skip or hide it. A test proves both orders (`secret-hooks.test.ts:134`, `:139`). | none | mitigated |
| S-003 | low | config | `.githooks/install.sh` | `extensions.worktreeConfig` stays on in `.git/config`. A linked worktree then reads `.git/config` only and gets the pack hooks after a setup run. | Run `install.sh` in a linked worktree. The README says so. | accepted |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | none | none | none | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| A setup run turns the secret scan off | `setup.sh` sets `core.hooksPath` in `.git/config` | `.githooks/` | high | medium | the worktree value of `install.sh` wins | none |

## Recommendations

1. Ask upstream for a doctor that accepts a hooks path whose hooks call the pack hooks.
