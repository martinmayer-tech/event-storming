---
title: "Security Report - Proximity chat and voice tutorial"
summary: "Security review of the chat and voice tutorial events."
status: "active"
version: "0.20.0"
---
# Security Report - Proximity chat and voice tutorial

**Feature:** 0000029-tutorial-proximity
**Version:** 0.20.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | `canvas-web` | `ChatPanel` in `src/canvas-web/src/ChatPanel.tsx` calls `onSend` with no argument. `CanvasPage.tsx` records `chat-sent` only. No message text reaches the event list or storage. | None. | mitigated |
| S-002 | low | privacy | `canvas-web` | `onVoiceJoined` in `src/canvas-web/src/voice.ts` reads the manager state and calls no `join`. Only **Join voice** opens the microphone, as ADR-0036 sets. | None. | mitigated |
| S-003 | informational | configuration | `e2e` | `src/e2e/tests/tutorial.spec.ts` launches Chromium with fake media flags for the whole file. The flags apply to tests only. | None. | accepted |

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
| Microphone without a press (R-002) | The tutorial joins voice | `canvas-web` | low | high | The tutorial only reads state | none |
| Text leak (R-003) | An event that carries the message | `canvas-web` | low | medium | The callback takes no argument | none |
| Forged event | A script on the page calls the callback | `canvas-web` | low | low | Events only advance the learner's own tutorial | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: "Microphone blocked" shows, the step stays open, and **Skip step** stays. Seen in the browser. |
| R-002 | mitigated: `onVoiceJoined` reads state only, tested in `voice-manager.test.ts` |
| R-003 | mitigated: tested in `chat-panel.test.tsx` and seen in storage |
| R-004 | mitigated: P2 updated every 20-step count |

## Recommendations

1. None for this row.
