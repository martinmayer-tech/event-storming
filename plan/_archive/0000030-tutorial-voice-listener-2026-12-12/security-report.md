---
title: "Security Report - Voice step with a listener"
summary: "Security review of the voice stats poll and the voice step check."
status: "active"
version: "0.21.0"
---
# Security Report - Voice step with a listener

**Feature:** 0000030-tutorial-voice-listener
**Version:** 0.21.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | injection | `canvas-web` | `hasAudioReceiverReport` at `src/canvas-web/src/voice.ts:146` reads browser stats records. It checks that each record is an object and compares `type` and `kind` to fixed strings. It renders and stores nothing. | None. | mitigated |
| S-002 | low | privacy | `canvas-web` | `onceVoiceHeard` and the poll read state and stats only. They call no `join`. Only **Join voice** opens the microphone, as ADR-0036 sets. | None. | mitigated |
| S-003 | low | data-exposure | `canvas-web` | The heard state is a boolean in page memory. It names no person, and no log or store holds it. | None. | mitigated |
| S-004 | informational | availability | `canvas-web` | The poll calls `getStats` once a second per connected link, at most `MAX_VOICE_LINKS`. A `polling` flag stops overlap, and teardown clears the timer. | None. | accepted |

No critical, high, or medium finding exists.

## Injection points

- The change adds no input from a person or a peer. A peer can't forge the heard state, because the check reads local RTCP stats and no relayed signal.

## Credential handling

- No change. The poll reads no token.

## Path traversal

- No changed code reads or writes a file.

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | - | none | - | none |

`pnpm audit --audit-level high` reports no known vulnerability.

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Microphone without a press (R-005) | The tutorial joins voice | `canvas-web` | low | high | The tutorial only reads state | none |
| Forged heard state | A peer sends a crafted signal | `canvas-web` | low | low | The check reads local stats only | none |
| Timer leak (R-003) | Leave without teardown | `canvas-web` | low | medium | Teardown clears the timer, and a test covers it | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: **Skip step** stays. Chromium lists the record, seen in the browser. |
| R-002 | mitigated: the step text asks for a second person and names **Skip step**, seen in the browser |
| R-003 | mitigated: REQ-001 AC-3 unit test |
| R-004 | mitigated: the browser spec waits up to 10 s and passed in every run |
| R-005 | mitigated: the poll and `onceVoiceHeard` read state only |

## Recommendations

1. None for this row.
