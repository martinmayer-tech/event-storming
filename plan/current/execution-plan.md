# Execution Plan - EventStorming stickies

**Feature:** 0000002-eventstorming-stickies
**Version:** 0.2.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-sticky-kinds.md](requirements/req-001-sticky-kinds.md) | Kind field, update, and delete in `board-model` |
| [req-002-palette-legend.md](requirements/req-002-palette-legend.md) | Kind palette, legend, and kind styles on the canvas page |
| [req-003-edit-move-delete.md](requirements/req-003-edit-move-delete.md) | Edit form, drag, and delete on the canvas page |
| [req-004-shared-changes-e2e.md](requirements/req-004-shared-changes-e2e.md) | Two-client Playwright suite for kinds, edits, moves, and deletes |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | An edit, move, or delete reaches a second client | Within 1 s | Playwright REQ-004 AC-1 to AC-3 |
| NFR-002 | Security | `board-model` rejects bad input | Kind in the eight ids, text of 500 characters or fewer, finite coordinates | Unit test REQ-001 AC-2 |
| NFR-003 | Accessibility | A kind shows by name, and its text stays legible | Contrast of 4.5:1 or more on each fill | Unit test REQ-002 AC-3 |
| NFR-004 | Performance | A drag does not flood the document | One update per drag | Unit test REQ-003 AC-2 |

## API Summary

No endpoint changes. The run adds no OpenAPI spec.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| WS | / | Hocuspocus sync, unchanged. Sticky maps now carry `kind`. | 0000001-walking-skeleton |

## Data Model Summary

The full schema is in `src/sync-server/docs/data-contract.md`. The migration proposal is `src/sync-server/docs/migrations/proposed-add-sticky-kind.md` (ADR-0007).

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas document | sync-server | canvas id | holds stickies |
| Sticky | sync-server (schema in board-model) | id, kind, text, x, y, createdAt | belongs to one canvas |

## Component Interactions

```mermaid
flowchart LR
    W[canvas-web] -->|WebSocket, Yjs| S[sync-server]
    W -->|imports kinds and operations| M[board-model]
    S -->|imports| M
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `addSticky` takes `kind`, `Sticky` gains `kind` | `src/board-model/test/board-model.test.ts` lines 24 to 34 (`toEqual(added)` still holds) | U1 |
| Public interface change: `addSticky` takes `kind`, `Sticky` gains `kind` | `src/sync-server/test/sync-server.test.ts` line 86 (`toEqual([added])` still holds, no edit) | U1 |
| Schema change: sticky maps gain `kind` | `src/board-model/test/board-model.test.ts` lines 95 to 116 build raw maps with no `kind`. They now prove the default. | U1 |
| Output change: list items show a kind name | `src/canvas-web/test/canvas-page.test.tsx` lines 82 and 110 match the whole item text | U2 |
| Output change: list items gain "Edit" and "Delete" buttons | `src/canvas-web/test/canvas-page.test.tsx` lines 82 and 110 | U3 |
| Output change: list items gain "Edit" and "Delete" buttons | `src/canvas-web/test/palette-legend.test.tsx` `stickyItems` matches the whole item text. U3 reads the `.sticky-label` span. | U3 |
| Output change: list items gain "Edit" and "Delete" buttons | `src/e2e/tests/two-clients.spec.ts` `stickies` matches the whole item text. U3 reads the `.sticky-label` span, so `pnpm test:e2e` stays green before U4. | U3 |
| Output change: list items show a kind name and buttons | `src/e2e/tests/two-clients.spec.ts` lines 50 and 57 match the whole item text. U2 already added the "Domain event: " prefix, since its list change broke the spec. | U2, U4 |
| New test file | `src/canvas-web/vite.config.ts` includes `test/**/*.test.tsx` and `test/**/*.test.ts` | U2, U3 |
| New test file | `src/e2e/playwright.config.ts` uses `testDir: "tests"` | U4 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| Hook change | none found | none |

## Branch-point reads

Base branch `origin/main`.

| File | Commit read | Unit |
|------|-------------|------|
| src/board-model/src/index.ts | 88ba374 | U1 |
| src/board-model/test/board-model.test.ts | 88ba374 | U1 |
| src/canvas-web/src/CanvasPage.tsx | 88ba374 | U2, U3 |
| src/canvas-web/src/StickyScene.tsx | 88ba374 | U2, U3 |
| src/canvas-web/src/styles.css | 88ba374 | U2, U3 |
| src/canvas-web/test/canvas-page.test.tsx | 88ba374 | U2, U3 |
| src/canvas-web/src/stickyStyles.ts | new | U2 |
| src/canvas-web/src/KindLegend.tsx | new | U2 |
| src/canvas-web/test/sticky-styles.test.ts | new | U2 |
| src/canvas-web/test/palette-legend.test.tsx | new | U2 |
| src/canvas-web/src/StickyEditForm.tsx | new | U3 |
| src/canvas-web/src/dragHandler.ts | new | U3 |
| src/canvas-web/test/edit-move-delete.test.tsx | new | U3 |
| src/canvas-web/test/drag-handler.test.ts | new | U3 |
| src/e2e/tests/two-clients.spec.ts | 88ba374 | U4 |
| src/e2e/tests/sticky-changes.spec.ts | new | U4 |
| src/sync-server/docs/data-contract.md | 88ba374 | U5 |
| src/board-model/docs/interface-contract.md | 88ba374 | U5 |
| src/board-model/component.yml | 88ba374 | U5 |
| src/canvas-web/docs/interface-contract.md | 88ba374 | U5 |
| src/canvas-web/component.yml | 88ba374 | U5 |
| docs/architecture-overview.md | 88ba374 | U5 |
| docs/component-registry.md | 88ba374 | U5 |
| README.md | 88ba374 | U5 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/index.ts`, `src/board-model/test/board-model.test.ts` | 1 | U2 and U3 import the kinds and the update and delete operations | none |
| U2 | U1 | `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/src/stickyStyles.ts`, `src/canvas-web/src/KindLegend.tsx`, `src/canvas-web/test/canvas-page.test.tsx`, `src/canvas-web/test/sticky-styles.test.ts`, `src/canvas-web/test/palette-legend.test.tsx`, `src/e2e/tests/two-clients.spec.ts` | 2 | U3 edits the same page, scene, styles, and page test | none |
| U3 | U2 | `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/src/StickyEditForm.tsx`, `src/canvas-web/src/dragHandler.ts`, `src/canvas-web/src/KindSelect.tsx`, `src/canvas-web/test/canvas-page.test.tsx`, `src/canvas-web/test/palette-legend.test.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx`, `src/canvas-web/test/drag-handler.test.ts`, `src/e2e/tests/two-clients.spec.ts` | 3 | Shares the page, scene, styles, and page test with U2, and reads its style table | none |
| U4 | U3 | `src/e2e/tests/sticky-changes.spec.ts`, `src/e2e/tests/two-clients.spec.ts` | 4 | none | port:1234, port:5173 |
| U5 | U3 | `docs/architecture-overview.md`, `docs/component-registry.md`, `README.md`, `src/sync-server/docs/data-contract.md`, `src/board-model/docs/interface-contract.md`, `src/board-model/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/component.yml` | 4 | none | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | The DDD Crew legend matches eventstorming.com guidance closely enough | The fills change in a later row |
| A-002 | A pure drag handler, apart from PixiJS, proves the write-once rule | A real drag in the browser writes more than once |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
