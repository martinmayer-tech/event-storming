---
title: "Acceptance Evidence - 0000038-storage-error-codes"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000038-storage-error-codes

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/sync-server/test/storage-error.test.ts`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1035 passed, 1 skipped, 0 failed. Baseline: 1031 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1: the new test passed `null` as the history cursor, and the typecheck refused it. The test now passes `undefined`. |

## Security

- No critical or high finding. Two low findings, both mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: with the tables renamed, progress GET, progress PUT, and history GET each answered 500. Each logged `storage-error` with code `42P01`.
- REQ-001 AC-2: each `storage-error` line held only `event`, `canvasId`, and `code`.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 cycle, 4 edits by the pass. The agent then made the ADR's copy counts agree.
- Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
