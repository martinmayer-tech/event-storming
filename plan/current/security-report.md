# Security Report - Bounded history writes

**Skill:** validate-and-accept
**Feature:** 0000018-bounded-history-writes
**Version:** 0.12.0

> The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** sync-server
**Review Scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | availability | sync-server | 0000009 finding S-003: the history queue had no bound. `src/sync-server/src/history.ts:308` now caps each canvas queue at 1,000 writes, and `:388` folds queued updates. | None. | mitigated |
| S-002 | low | data-exposure | sync-server | `history-dropped` at `src/sync-server/src/history.ts:311` and `:325` logs the canvas id and a count. It never logs a name, an excerpt, or a sticky id. | None. | mitigated |
| S-003 | low | audit | sync-server | While PostgreSQL lags, an editor who sends more than 1,000 changes fills the queue. Later changes by other writers then get no history entry. The edits still apply. | Accept for now. A writer can already push older entries out through the 10,000 cap. | accepted |
| S-004 | informational | config | sync-server | `src/sync-server/src/history.ts:181` keeps the trim counter in memory. Two processes on one canvas could each add 99 rows before a trim. | Keep one sync-server process per canvas. Quirk Q-28 records it. | accepted |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | n/a | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Memory exhaustion through history writes | Many fast edits while PostgreSQL lags | sync-server | low | low | Queue cap and update folding | none |
| History gaps | A flood of edits during database lag | sync-server | low | low | The drop log names the canvas and count | Entries past the cap stay lost |

## Recommendations

1. None before production. Every finding is low or informational.
