---
title: "Acceptance Evidence - 0000111-yjs-single-value-fields"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000111-yjs-single-value-fields

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/board-model/test/schema.test.ts:362` and `src/sync-server/test/update-check.test.ts:419`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1223 passed, 1 skipped, 0 failed. Baseline: 1219 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- One medium finding, mitigated: a forged update hid unbounded data behind a short field value. No critical or high finding. See `security-report.md`.

## Run evidence

- The update check refused `ContentAny` and `ContentString` text items of 100 KB. Before the fix, both passed and the stored state grew past 100 KB.
- A hidden phase got `canvas key phase holds more than one value`.
- The same text update through `beforeSync` got `invalid-update`. A one-value control update passed.
- The tests failed on the old code and pass on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
