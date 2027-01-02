# Execution Plan - A touch device shares the centre of its view, and one name per person

**Feature:** 0000231-touch-cursor-centre, with 0000232-one-name-per-person
**Version:** 0.65.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | none |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-touch-centre-cursor.md](requirements/req-001-touch-centre-cursor.md) | A touch-only device shares the centre of its view as its cursor |
| [req-002-mouse-cursor-unchanged.md](requirements/req-002-mouse-cursor-unchanged.md) | Mouse and pen keep their cursor, and touches never move it |
| [req-003-username-everywhere.md](requirements/req-003-username-everywhere.md) | The voice icon shows the username, as every other view does |
| [req-004-full-name-tooltip.md](requirements/req-004-full-name-tooltip.md) | The avatar tooltip shows the full name beside the username |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Privacy | A full name comes from verified claims only and never holds `@` | unit tests pass | `voice-icons.test.ts` in sync-server |
| NFR-002 | Docs | The prose check passes on each changed file | exit 0 | `prose-check.mjs check` |

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| `StickyScene.tsx` pointer handler changes | `live-cursors.test.tsx` and `live-cursors.spec.ts` name the cursor | U1 |
| `firstName` becomes `fullName` | `voice-spot.test.ts`, `voice-session.test.ts`, `voice-board.test.ts`, `voice-icons.test.ts` in canvas-web and sync-server | U2 |
| `PresenceList` tooltip | `presence-list.test.tsx` | U3 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/touchCursor.ts` | new | U1 |
| `src/canvas-web/test/touch-cursor.test.ts` | new | U1 |
| `src/canvas-web/src/StickyScene.tsx` | 6a7d6d41 | U1 |
| `src/e2e/tests/touch-cursor.spec.ts` | new | U1 |
| `src/board-model/src/liveAwareness.ts` | 05bd2b13 | U2 |
| `src/sync-server/src/auth.ts` | 05bd2b13 | U2 |
| `src/sync-server/src/presence.ts` | 05bd2b13 | U2 |
| `src/sync-server/src/awarenessFilter.ts` | 05bd2b13 | U2 |
| `src/sync-server/src/workshopRelay.ts` | 05bd2b13 | U2 |
| `src/sync-server/src/index.ts` | 0dded9b1 | U2 |
| `src/canvas-web/src/session.ts` | d3956889 | U2 |
| `src/canvas-web/src/voiceIcons.ts` | beccb31c | U2 |
| `src/canvas-web/src/PresenceList.tsx` | 1e5410a8 | U3 |
| `src/canvas-web/src/CanvasPage.tsx` | 0dded9b1 | U3 |
| `docs/decisions-index.md` | 6a7d6d41 | U4 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `touchCursor.ts`, `StickyScene.tsx`, and their tests | 1 | none | `StickyScene.tsx` |
| U2 | none | the name field across board-model, sync-server, and canvas-web | 1 | none | none |
| U3 | U2 | `PresenceList.tsx`, `CanvasPage.tsx`, and their tests | 2 | reads `fullName` from U2 | `CanvasPage.tsx` |
| U4 | U3 | `docs/decisions-index.md`, `docs/adr/`, the coverage docs, and the manifests | 3 | names U1 to U3 | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Keycloak puts `given_name` and `family_name` in the access token | The tooltip shows the username alone |

## Open Questions

None.
