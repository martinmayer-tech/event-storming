# Acceptance evidence - 0000230-touch-pan

## Checks

- `prose-check.mjs check` exits 0 on every changed Markdown file.
- `docs-check.mjs check` exits 0. `docs-check.mjs ship --base origin/main` asks only for the decisions index row, which P4 adds.
- `consistency-check.mjs` prints `clean`.
- `eslint` and `tsc --noEmit` pass on the changed files.
- The clean-clone suite result is in the build log.

## Docs edit pass

One cycle over the README, the interface contract, the coverage docs, ADR-0236, and the overview, registry, and graph against `writing-standards.md`. The docs diff is under 30 lines outside the ADR. The final `prose-check.mjs check` exits 0.

## Criteria

| Criterion | Outcome | Evidence |
|-----------|---------|----------|
| REQ-001 AC-1: pan and zoom | pass | `src/canvas-web/test/touch-gesture.test.ts:6`, `:17`, and `:27`. `src/canvas-web/test/touch-pan.test.tsx:113`. `src/e2e/tests/touch-pan.spec.ts:113` passed in Chromium |
| REQ-001 AC-2: the first finger's marquee | pass | `src/canvas-web/test/touch-pan.test.tsx:113` and `:172`. `src/e2e/tests/touch-pan.spec.ts:113` |
| REQ-001 AC-3: the first finger's drag | pass | `src/canvas-web/test/touch-pan.test.tsx:141`. `src/e2e/tests/touch-pan.spec.ts:149` |
| REQ-002 AC-1: one finger | pass | `src/canvas-web/test/touch-pan.test.tsx:194`. `src/e2e/tests/touch-pan.spec.ts:163` on a 390 by 844 viewport |
| REQ-002 AC-2: a lift | pass | `src/canvas-web/test/touch-gesture.test.ts:47` and `:62`. `src/canvas-web/test/touch-pan.test.tsx:215`. Each `twoFingerDrag` in the spec moves the last finger after a lift |
| REQ-002 AC-3: other input | pass | `src/canvas-web/test/touch-pan.test.tsx:233`. The canvas-web suite passed, 1089 tests. `pan-zoom.spec.ts` and `multi-select.spec.ts` passed in Chromium |
| NFR-001: deferred cull | pass | `listenForTouch` calls `setView` with `defer` at `src/canvas-web/src/StickyScene.tsx:1593`. The CI perf gate runs on the PR |
