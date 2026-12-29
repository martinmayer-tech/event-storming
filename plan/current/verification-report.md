# Verification Report - 0000200-dense-layout

## Started

- Every Vitest suite, lint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- The agent ran `board-objects.spec.ts`, `multi-select.spec.ts`, `tidy-up.spec.ts`, `edit-in-place.spec.ts`, and `book-notation.spec.ts` in local Playwright on Chromium. It used its own servers on ports 1240 and 5180, and all five passed.
- The agent also ran `pan-zoom.spec.ts`, `shared-changes.spec.ts`, `phases-notes.spec.ts`, `icon-buttons.spec.ts`, `smooth-board.spec.ts`, and `keyboard.spec.ts`. All 17 cases passed.
- `agent-tokens-batches.spec.ts` failed locally on its first step. The local account service gave the **Team** page an answer it could not use, so no **Agent tokens** link showed. The change does not touch that page. CI runs the spec against its own stack.
- The agent looked at an agent-built board in a real browser at 100 percent and at the fit zoom of 58 percent.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: dense batch layout | Vitest and a browser look | verified | dense-layout.test.ts, agent-batch.test.ts, agent-batch-v2.test.ts, and the screenshots |
| REQ-002: seeded offsets | Vitest | verified | dense-layout.test.ts and sticky-batches-api.test.ts |
| REQ-003: tight tidy | Vitest and Playwright | verified | dense-layout.test.ts, arrange.test.ts, arrange-api.test.ts, and tidy-up.spec.ts |
| REQ-004: pivotal tool and add form | Vitest and Playwright | verified | pivotal-tools.test.ts, canvas-page.test.tsx, multi-select.spec.ts, and board-objects.spec.ts |
| REQ-005: agent guidance | Vitest | verified | freeform-guidance.test.ts and facilitation.test.ts |
| REQ-006: docs and ADR | Docs checks | verified | docs-check, prose-check, and ADR-0200 |
| Firefox and WebKit | Playwright in CI | pending CI | the e2e suites |
