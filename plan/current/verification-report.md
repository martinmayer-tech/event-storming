# Verification Report - 0000195-export-pdf-poster

## Started

- Every Vitest suite, eslint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- `pdftotext` and `pdftoppm` read a generated PDF. It held 4 pages, Inter with a ToUnicode map, and real text.
- Playwright from the e2e package ran `export-poster-report.spec.ts`, `export-image.spec.ts`, and nearby menu specs in Chromium, on ports 1240 and 5180. CI runs every Playwright suite on three browsers.
- `agents.spec.ts` calls port 1234 directly, so it can't pass on the temporary ports. `account.spec.ts` and `team.spec.ts` failed locally because the account service answer was unusable. The change does not touch either page.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: poster plan | Vitest | verified | poster.test.ts |
| REQ-002: PDF export | Vitest, Playwright with axe-core, and screenshots | verified | export-poster-report.test.tsx, export-poster-report.spec.ts, and the poster screenshots |
| REQ-003: report builder | Vitest | verified | report.test.ts |
| REQ-004: report export | Vitest, Playwright with axe-core, and screenshots | verified | export-poster-report.test.tsx, export-poster-report.spec.ts, and the report screenshot |
| REQ-005: report route and MCP tool | Vitest | verified | board-report-api.test.ts and board-report-tool.test.ts |
| REQ-006: docs and records | Docs checks | verified | docs-check, prose-check, coverage-counts.test.ts, and ADR-0208 |
| Playwright on three browsers | CI | pending CI | the e2e suites |
