---
title: "Acceptance evidence - 0000233-board-items-model"
summary: "Checks, security, execution, and docs results for bundle 2: items, shapes, drawing, free text, and plain stickies."
---
# Acceptance evidence - 0000233-board-items-model

## Checks

| Check | Result |
|-------|--------|
| Library audit | No library added |
| Lint | `eslint .` clean |
| Typecheck | `tsc -p .` clean in board-model, sync-server, agent-mcp, canvas-web, and e2e |
| Tests | 3,070 passed, 0 failed, 138 skipped for PostgreSQL and Keycloak |
| Browser spec | `items.spec.ts` 5 passed in Chromium on a throwaway stack. CI runs Firefox and WebKit. |
| Archetype gates | none installed |
| Docs check | `docs-check.mjs ship` ok |

Self-corrections: 2.

- The first phone run stored a stroke during a two-finger pan. The item listener now counts touch pointers itself (`src/canvas-web/src/itemTools.ts`, `listenForItemTools`).
- The item toolbar sat under the board header on a phone. It now sits below it (`src/canvas-web/src/styles.css`, the 640 pixel media rule).

## Requirement coverage

| Requirement | Tests |
|-------------|-------|
| REQ-001 | `src/board-model/test/items.test.ts`, `src/sync-server/test/items-api.test.ts`, `src/canvas-web/test/items.test.tsx` |
| REQ-002 | `src/sync-server/test/items-api.test.ts`, `src/agent-mcp/test/item-tools.test.ts` |
| REQ-003 | `src/canvas-web/test/items.test.tsx`, `src/e2e/tests/items.spec.ts` |
| REQ-004 | `src/board-model/test/items.test.ts`, `src/canvas-web/test/items.test.tsx`, `src/e2e/tests/items.spec.ts` |
| REQ-005 | `src/canvas-web/test/items.test.tsx`, `src/e2e/tests/items.spec.ts` |
| REQ-006 | `src/board-model/test/items-export.test.ts` |

## Security

No critical or high finding. The code mitigates two medium findings. The update check refuses forged items, and caps bound stroke size. See `plan/current/security-report.md`.

## Execution

- 16 criteria verified by a browser run, an HTTP request, or the MCP server over stdio.
- REQ-002 AC-3 is `not-verifiable` on the throwaway stack, which held no viewer share. A unit test covers it.
- REQ-006 AC-2 is `unverified (docs only)`. A unit test saves and loads a snapshot with items.
- See `plan/current/verification-report.md`.

## Search evidence

- Playwright Firefox and WebKit builds: not found in the local Playwright cache. CI installs both.
- `pnpm`: not found on `PATH`. Each package ran its suite with `npx`.

## Docs edit pass

- Changed docs: `README.md` and 9 files under `docs/`.
- Cycles: 1. Three wording fixes in `docs/agent-mcp.md`, `docs/api-index.md`, and `docs/component-registry.md`.
- Final `prose-check.mjs` exit code: 0.

## Live server

The live server runs 0.64.0 and refuses the `items` root. Update it with `deploy/server/update.sh` before anyone draws.
