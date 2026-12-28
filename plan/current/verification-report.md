# Verification Report - 0000176-book-tutorial

## Started

- Every Vitest suite, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own sync server on port 1240 and the built pages on port 5180. A local Playwright config drove them, and it stays out of git.
- `guided-content.spec.ts` passed 2 of 2 in Chromium. Its first run failed, because the Workshop panel covered the wrapped dock at 768 px.
- `tutorial.spec.ts`, `workshop-running`, `home`, `board-chrome`, `book-notation`, `a11y`, `phases-notes`, `board-objects`, `keyboard`, `icon-buttons`, `multi-select`, and `edit-in-place` passed.
- The tutorial voice case failed here, as it did before this run, because this machine plays no fake audio. CI judges it.
- `perf/scaleLatency.test.ts` failed once while five suites ran at the same time, and passed alone.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: glossary kind, rephrase flag, templates, and wrap-up checks | Vitest | verified | guided-content.test.ts, 16 cases |
| REQ-002: server and agent tools | Vitest | verified | workshop-api.test.ts and workshop-tools.test.ts, one new case each |
| REQ-003: shared page hooks | Vitest | verified | guided-hooks.test.tsx, 4 cases |
| REQ-004: tutorial follows the book | Vitest and Playwright | verified | book-tutorial.test.tsx, 10 cases, the updated tutorial tests, and tutorial.spec.ts |
| REQ-005: board templates | Vitest and Playwright | verified | board-templates.test.tsx, 11 cases, and the template step of guided-content.spec.ts |
| REQ-006: glossary, rephrase flag, and wrap-up | Vitest and Playwright | verified | glossary-wrap-up.test.tsx, 13 cases, and the spec |
| REQ-007: WebKit shards and product version | Vitest | verified | browser-projects.test.ts and product-version.test.ts |
| REQ-008 AC-1: browser spec with axe-core | Playwright | verified | No serious or critical violation on the home page, the rephrase toggle, or the wrap-up check |
| REQ-008 AC-2: layout at every width | Playwright | verified | The dock and the Workshop panel stay apart at 1600, 1280, 1024, 900, 768, and 640 px |
| REQ-008 AC-3: records | Review | verified | ADR-0193, the decisions index, the coverage counts, the versions, and the changelog |
| Render on change and the perf gate | Review and CI | verified locally by review | The flag draws through the badge key, only for stickies on screen. The CI Performance gate measures the change. |
