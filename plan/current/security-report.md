# Security Report - A touch device shares the centre of its view, and one name per person

**Feature:** 0000231-touch-cursor-centre, with 0000232-one-name-per-person
**Version:** 0.65.0

> It is advisory. The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** canvas-web, board-model, sync-server
**Review Scope:** the diff of the three components and their tests

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | informational | input handling | `src/canvas-web/src/StickyScene.tsx:2118` | The centre cursor reads only the canvas rectangle, the visual viewport, and the view. It goes through `session.setCursor`, which rounds, drops a repeat, and paces it, so it sends no more than a mouse does. | none | accepted |
| S-002 | low | privacy | `src/sync-server/src/presence.ts` | The awareness user now carries the full name, where it carried the first name. Only people with access to the board receive awareness. Agents and the presence route never see it. | none | accepted |
| S-003 | informational | input validation | `src/sync-server/src/presence.ts`, `src/board-model/src/liveAwareness.ts` | The full name comes from verified claims only. A part with `@`, a control character, or no letter drops the whole name, and the name stops at 64 code points. The page reads only an exact stamped value and renders it as text in a `title`. | none | accepted |
| S-004 | informational | test data | `src/e2e/tests/touch-cursor.spec.ts` | The spec signs in as the fixture users `alice` and `bob` through the shared `signIn` helper. It holds no credential of its own. | none | accepted |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | none | none | none | none |
