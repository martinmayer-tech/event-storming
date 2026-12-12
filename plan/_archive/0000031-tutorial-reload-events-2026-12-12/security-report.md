---
title: "Security Report - Tutorial actions survive a reload"
summary: "Security review of the saved tutorial step actions."
status: "active"
version: "0.22.0"
---
# Security Report - Tutorial actions survive a reload

**Feature:** 0000031-tutorial-reload-events
**Version:** 0.22.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | injection | `canvas-web` | `distinctEvents` at `src/canvas-web/src/tutorialProgress.ts:75` keeps only known event names, each once. `heard` loads true only for a boolean true at `:131`. The loader rebuilds the record from known fields. | None. | mitigated |
| S-002 | low | data-exposure | `canvas-web` | The entry holds event names and a boolean. The browser check found no message text in it. | None. | mitigated |
| S-003 | low | data-exposure | `canvas-web` | Sign-out still removes every `event-storming:tutorial:` key, so the new fields leave with the rest. | None. | mitigated |

No critical, high, or medium finding exists.

## Injection points

- localStorage is the only new input. A script on the page can change it. The loader drops unknown names and values, and the panel renders no stored text.

## Credential handling

- No change. The entry holds no token.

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
| Crafted record (R-001) | A script writes a long or odd entry | `canvas-web` | low | low | Known names only, at most 3 | none |
| Text leak | Message text in the entry | `canvas-web` | low | medium | Events hold names only | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: `distinctEvents`, unit test REQ-002 AC-3 |
| R-002 | mitigated: the save effect returns early when nothing grew, and the unit test counts saves |
| R-003 | accepted: an older build rejects version 3, and the learner restarts the tutorial |
| R-004 | mitigated: `goTo` saves `events: []`, seen in the browser |

## Recommendations

1. None for this row.
