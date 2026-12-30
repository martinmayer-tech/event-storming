# Verification Report - 0000194-export-images

## Started

- Every Vitest suite, eslint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- `export-image.spec.ts` ran in local Chromium against a build on ports 1240 and 5180, and passed 2 of 2. CI runs every Playwright suite on three browsers.
- Screenshots compared the board, the app's PNG, and the server's PNG of one seeded board. All three show the dashed pivotal lines, the fitted text, and the turned diamond text.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: shared renderer | Vitest | verified | board-image.test.ts, and canvas-web after the move |
| REQ-002: app export | Vitest and Playwright | verified | export-image.test.tsx and export-image.spec.ts |
| REQ-003: image route | Vitest | verified | board-image-api.test.ts |
| REQ-004: MCP tool | Vitest | verified | board-image-tool.test.ts and the tool count tests |
| REQ-005: docs and records | Docs checks | verified | docs-check, prose-check, coverage-counts.test.ts, and ADR-0203 |
| Playwright on three browsers | CI | pending CI | the e2e suites |
