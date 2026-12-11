---
title: "Security Report - EventStorming session tutorial"
summary: "Security review of the session steps, the note flag, and progress version 2."
status: "active"
version: "0.18.0"
---
# Security Report - EventStorming session tutorial

**Feature:** 0000027-tutorial-eventstorming
**Version:** 0.18.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | `canvas-web` | `snapshotCanvas` in `src/canvas-web/src/tutorial.ts` now records whether each sticky holds a technology note. The flag reaches localStorage. It reveals that a note exists, never its content. | None. | accepted |
| S-002 | low | injection | `canvas-web` | `parseProgress` in `src/canvas-web/src/tutorialProgress.ts` accepts a version 1 index or a version 2 id. Both resolve only to a known step id. A `note` field must be a boolean or absent. | None. | mitigated |
| S-003 | informational | injection | `canvas-web` | New step text in `tutorial.ts` and the section line in `TutorialPanel.tsx` render as React text. | None. | mitigated |

No critical, high, or medium finding exists.

## Credential handling

- No change. The tutorial reads no token, and sign-out still clears every tutorial key.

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
| Shifted index (R-001) | Saved version 1 progress after the change | `canvas-web` | high | low | The version 1 map | none |
| Palette mismatch (R-002) | A step asks for a kind the phase hides | `canvas-web` | medium | medium | Each phase step comes first | none |
| Note leak (R-003) | The note flag in storage | `canvas-web` | low | low | A boolean only | Presence of a note shows (S-001) |
| Forged entry | A crafted localStorage value | `canvas-web` | low | low | Shape check and known step ids | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: `VERSION_1_STEP_IDS` in `tutorialProgress.ts`, tested and seen in the browser |
| R-002 | mitigated: the step order, tested in `tutorial.test.ts` and seen in the browser |
| R-003 | mitigated: the flag is a boolean, tested in `tutorial.test.ts` |
| R-004 | mitigated: P2 updated every six-step count |
| R-005 | open: sixteen steps, eased by sections and **Skip step** |

## Recommendations

1. None for this row.
