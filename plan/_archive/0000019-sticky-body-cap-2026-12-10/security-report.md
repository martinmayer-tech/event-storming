# Security Report - Sticky body cap

**Skill:** validate-and-accept
**Feature:** 0000019-sticky-body-cap
**Version:** 0.13.0

> The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** sync-server
**Review Scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | input | sync-server | 0000010 finding S-003: a valid sticky sent as escaped JSON exceeded the 4,096-byte cap. `src/sync-server/src/canvasApi.ts` now reads sticky bodies with `MAX_STICKY_BODY_BYTES`, 8,192 bytes. | None. | mitigated |
| S-002 | low | availability | sync-server | A sticky request can hold up to 8,192 bytes in memory while the server reads it, twice the old cap. `readJsonBody` in `src/sync-server/src/api.ts` still refuses a declared `Content-Length` over the cap and stops at the first byte past it. | None. | accepted |
| S-003 | informational | input | sync-server | Field checks run after the read, as before. A body under the cap that breaks a field limit still gets 400 `invalid-sticky`. | None. | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | n/a | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Memory pressure through large bodies | Many 8 KiB sticky requests | sync-server | low | low | The cap stops each read at 8,192 bytes, and every route needs a token | none |

## Recommendations

1. None before production. Every finding is low or informational.
