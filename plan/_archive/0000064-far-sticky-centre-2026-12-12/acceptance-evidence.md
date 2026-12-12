---
title: "Acceptance Evidence - 0000064-far-sticky-centre"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000064-far-sticky-centre

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/board-model/test/board-model.test.ts:125`, AC-2 at `src/sync-server/test/canvas-api.test.ts:448` and `src/board-model/test/schema.test.ts:323`, AC-3 at `src/board-model/test/canvas-json.test.ts:285`. REQ-002 AC-1 at `src/canvas-web/test/keyboard-move.test.tsx:156`, AC-2 at `src/canvas-web/test/edit-move-delete.test.tsx:344` and `:360`. REQ-003 AC-1 at `src/agent-mcp/test/sticky-tools.test.ts:134`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1123 passed, 1 skipped, 0 failed. Baseline: 1114 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- Two low findings. The agent accepts one: a modified Yjs client can still write a far sticky. See `security-report.md`.

## Run evidence

- In the browser, the new code kept **Save** off at X 1e9 and saved a hotspot at x 1e8.
- **Pain points** centred that hotspot. A drag from the centre clamped x at the edge, and an inward drag moved it.
- The old code saved x 2e9, and **Pain points** could not centre it.
- Route and MCP tests on a live in-process server refused far coordinates with the existing errors.

## Search evidence

- No program reported missing.

## Docs edit pass

- 16 changed docs, 1 subagent, 2 cycles, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
