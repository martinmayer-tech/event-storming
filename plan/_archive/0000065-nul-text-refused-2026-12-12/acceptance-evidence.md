---
title: "Acceptance Evidence - 0000065-nul-text-refused"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000065-nul-text-refused

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/history.test.ts:150`, AC-2 at `src/sync-server/test/history-store.test.ts:192`. REQ-002 AC-1 at `src/sync-server/test/tutorial-progress-api.test.ts:127`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1126 passed, 1 skipped, 0 failed. Baseline: 1123 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- One medium and two low findings, all mitigated. See `security-report.md`.

## Run evidence

- A real sync server on PostgreSQL recorded the add and delete of a sticky with U+0000 in its text. Each excerpt held U+FFFD.
- The old code stored no entry for that sticky and logged 2 `history-write-failed` lines.
- A progress body with U+0000, or one nested 100,000 levels deep, answered 400 `invalid-body`. The old code answered 500.

## Search evidence

- No program reported missing.

## Docs edit pass

- 11 changed docs, 1 subagent, 2 cycles, 3 edits. Final `prose-check.mjs` exit code 0 on the Markdown docs. `docs-check.mjs check` exit code 0.
