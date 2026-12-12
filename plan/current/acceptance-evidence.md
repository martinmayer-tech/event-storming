---
title: "Acceptance Evidence - 0000061-sticky-id-case"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000061-sticky-id-case

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/board-model/test/canvas-json.test.ts:404`. AC-2 at `:412` and `:416`. REQ-002 AC-1 and AC-2 at `src/sync-server/test/canvas-api.test.ts:460`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1110 passed, 1 skipped, 0 failed. Baseline: 1107 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- Two low findings, both mitigated. The role check runs before any lookup. See `security-report.md`.

## Run evidence

- On a live memory sync server, the new code stored an upper-case import id in lower case.
- A lower-case re-import skipped it. Get, patch, and delete each reached it.
- The old code stored the id in upper case and imported a duplicate on re-import. The upper-case sticky stayed after the delete.
- A worker restart stopped PostgreSQL and dockerd during P2. The first full suite failed 50 database cases. The rerun after the restart passed.

## Search evidence

- No program reported missing.

## Docs edit pass

- 11 changed docs, 1 subagent, 1 cycle, 4 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
