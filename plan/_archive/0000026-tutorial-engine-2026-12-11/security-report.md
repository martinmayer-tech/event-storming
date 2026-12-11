---
title: "Security Report - Tutorial engine and first steps"
summary: "Security review of the tutorial engine, the Tutorial panel, and its localStorage progress."
status: "active"
version: "0.17.0"
---
# Security Report - Tutorial engine and first steps

**Feature:** 0000026-tutorial-engine
**Version:** 0.17.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | `canvas-web` | `src/canvas-web/src/tutorialProgress.ts` stores sticky ids, kinds, positions, and the phase in localStorage until sign-out. A person who closes the browser without sign-out leaves them in the profile. They hold no sticky text. | None. The IndexedDB copy of ADR-0017 already holds the whole canvas under the same rule. | accepted |
| S-002 | low | injection | `canvas-web` | `parseProgress` in `src/canvas-web/src/tutorialProgress.ts` reads stored JSON. It checks the version, the step range, the phase, and each sticky field, then copies only known fields. A forged value can only choose a step or a start snapshot. | None. | mitigated |
| S-003 | informational | injection | `canvas-web` | `src/canvas-web/src/TutorialPanel.tsx` renders fixed step text as React text nodes. No `dangerouslySetInnerHTML` exists. The outside link at line 119 carries `rel="noreferrer"`, which also sets `noopener`. | None. | mitigated |
| S-004 | informational | access | `canvas-web` | A viewer can open the panel. The tutorial writes nothing to the canvas, and the server keeps each role check. | None. | mitigated |

No critical, high, or medium finding exists.

## Credential handling

- The tutorial reads no token. The progress key holds the `sub` claim, which `localStore.ts` already uses in IndexedDB names.
- Sign-out removes every tutorial key in `main.tsx`, before the page leaves for the identity provider. The browser click-through observed 1 key before sign-out and 0 after.

## Path traversal

- No tutorial code reads or writes a file.

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | - | none | - | none |

The run adds no package. `pnpm audit --audit-level high` reports no known vulnerability.

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Group completes a step (R-001) | Another collaborator adds stickies | `canvas-web` | medium | low | Step text says group work counts | none |
| Slow checks (R-002) | A large canvas with the panel open | `canvas-web` | low | medium | Checks run only while the panel is open, and the unit test holds 2,000 stickies under 10 ms | none |
| Shared browser (R-003) | The next person reads progress | `canvas-web` | low | medium | No text stored, and sign-out clears every key | A closed browser without sign-out keeps the key (S-001) |
| Malformed value (R-004) | A broken or forged stored value | `canvas-web` | low | medium | `parseProgress` shape check | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: the group note in each checked step of `tutorial.ts` |
| R-002 | mitigated: `TutorialPanel.tsx` observes the document only while open, tested in `tutorial.test.ts` AC-3 |
| R-003 | mitigated: no text in the snapshot, and `clearAllTutorialProgress` at sign-out, tested in `tutorial-progress.test.ts` AC-3 |
| R-004 | mitigated: tested in `tutorial-progress.test.ts` AC-2 |
| R-005 | mitigated: the canvas-web suite passes with the new header button |
| R-006 | mitigated: axe-core found no serious or critical issue in `tutorial.spec.ts` |

## Recommendations

1. None for this row.
