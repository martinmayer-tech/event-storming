---
title: "Risk Register - EventStorming stickies"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.2.0"
---
# Risk Register - EventStorming stickies

**Feature:** 0000002-eventstorming-stickies
**Version:** 0.2.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A drag writes a position on every pointer move and floods the document with updates | medium | medium | The scene moves the node locally and writes once on pointer up. REQ-003 AC-2 counts one update. | open |
| R-002 | technical | PixiJS pointer events fail in headless Chromium, so an end-to-end drag test flakes | low | low | The Playwright suite moves stickies through the edit form. A unit test drives the drag handler. | open |
| R-003 | security | A client with no checks writes an unknown `kind` straight into the Yjs document | medium | low | `canvas-web` draws an unknown kind with the domain-event style and name. Backlog 0000013 adds server checks. | accepted |
| R-004 | operational | Tests that match the whole text of a list item break once items show a kind name and buttons | high | low | The units in the Test impact table update `canvas-page.test.tsx` and `two-clients.spec.ts` | open |
| R-005 | technical | A collaborator saves the edit form after another client deletes the sticky | medium | low | `updateSticky` returns `false` and writes nothing. The form closes when its sticky goes. | open |
| R-006 | compliance | The DDD Crew colours differ from eventstorming.com guidance | low | medium | One style table holds every fill, so a later row changes colours with no schema change (ADR-0006) | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The DDD Crew legend matches eventstorming.com guidance closely enough | The fills change in a later row | open |
| A-002 | A pure drag handler, apart from PixiJS, proves the write-once rule | A real drag in the browser writes more than once | open |
