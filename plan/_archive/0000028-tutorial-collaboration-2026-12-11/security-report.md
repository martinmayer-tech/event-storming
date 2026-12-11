---
title: "Security Report - Collaboration tutorial"
summary: "Security review of the activity input, the panel events, and the person count."
status: "active"
version: "0.19.0"
---
# Security Report - Collaboration tutorial

**Feature:** 0000028-tutorial-collaboration
**Version:** 0.19.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | `canvas-web` | `SharePanel` in `src/canvas-web/src/SharePanel.tsx` calls `onInvite` with no argument. `CanvasPage.tsx` records the name `invite-sent` only. No email reaches the event list or storage. | None. | mitigated |
| S-002 | informational | injection | `canvas-web` | `TutorialEvent` in `src/canvas-web/src/tutorial.ts` is a fixed union. No user input becomes an event. | None. | mitigated |
| S-003 | informational | access | `canvas-web` | The share step adds no route. The server keeps the owner check on invites. | None. | mitigated |

No critical, high, or medium finding exists.

## Credential handling

- No change. The tutorial reads no token, and the events hold no secret.

## Path traversal

- No tutorial code reads or writes a file.

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | - | none | - | none |

`pnpm audit --audit-level high` reports no known vulnerability.

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Email leak (R-003) | An event that carries the invite address | `canvas-web` | low | medium | The callback takes no argument | none |
| Second tab as a person (A-001) | One person opens two tabs | `canvas-web` | medium | low | One presence entry per subject (ADR-0023) | none |
| Forged event | A script on the page calls the callback | `canvas-web` | low | low | Events only advance the learner's own tutorial | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: the share step body names **Skip step** for others |
| R-002 | mitigated: the presence step body names a private window with another person |
| R-003 | mitigated: tested in `share-panel.test.tsx` and seen in storage |
| R-004 | mitigated: P2 updated every 16-step count |
| R-005 | mitigated: the panel slices events from the step start, tested and seen in the browser |

## Recommendations

1. None for this row.
