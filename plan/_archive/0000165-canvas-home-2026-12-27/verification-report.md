# Verification Report - 0000165-canvas-home

## Started

- Every Vitest suite, lint, and the type checks ran on the tree. The sync-server suite ran against a PostgreSQL 16 container of the agent's own on port 55432.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent left it alone. CI runs every Playwright spec, the new `home.spec.ts` among them, in three browsers.
- A Vite page on port 5199 drew the home page and the rename control with sample data. The agent compared it with `Canvases.dc.html`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: default name and storage | Vitest | verified | canvas-name.test.ts reads `Untitled canvas` and writes no root. canvas-summaries.test.ts reads the stored name from PostgreSQL |
| REQ-001 AC-2: rename by role | Vitest | verified | canvas-home.test.ts renames as owner, editor, and editor token, and gets 403 for a viewer and a viewer token. phase-tools.test.ts calls both MCP tools |
| REQ-001 AC-3: name rules | Vitest | verified | canvas-home.test.ts sends a blank, a long, and a control-character name, and a forged Yjs write. Each answers an error and changes nothing |
| REQ-001 AC-4: canvas file | Vitest | verified | canvas-name.test.ts and canvas-home.test.ts export the name and import it into a canvas with and without a name |
| REQ-002 AC-1 and AC-2: list content | Vitest | verified | canvas-home.test.ts lists owned, shared, and invited canvases and leaves out a canvas the caller can't open. access.test.ts runs `canvasesOf` on memory and PostgreSQL |
| REQ-002 AC-3: list auth | Vitest | verified | canvas-home.test.ts gets 401 with no token and a bad token, 403 with an agent token, and 403 from a foreign origin |
| REQ-002 AC-4: stable change time | Vitest | verified | canvas-home.test.ts and canvas-summaries.test.ts read a canvas and find `changedAt` unchanged |
| REQ-003 AC-1 to AC-5: the home page | Vitest, Playwright in CI, and a visual check | verified | canvas-home.test.tsx covers the filter, search, cards, empty states, and the failed load. home.spec.ts runs New canvas and both filters in a real browser |
| REQ-003 AC-6: WCAG 2.2 AA | axe-core in CI | verified | home.spec.ts scans the home page and the rename form |
| REQ-004 AC-1 to AC-4: the board name | Vitest and Playwright in CI | verified | canvas-home.test.tsx renames, cancels with Escape, shows the error, and hides **Rename** for a viewer. home.spec.ts renames on a live board |

## Tests

| Suite | Passed | Skipped |
|-------|--------|---------|
| board-model | 286 | 0 |
| sync-server, with PostgreSQL | 535 | 7, the Keycloak cases and one skip by design |
| canvas-web | 491 | 0 |
| agent-mcp | 145 | 0 |
| e2e vitest | 158 | 0 |
