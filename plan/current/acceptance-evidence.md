---
title: "Acceptance Evidence - 0000113-yjs-sticky-list-content"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000113-yjs-sticky-list-content

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/board-model/test/schema.test.ts:403` and `src/sync-server/test/update-check.test.ts:455`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1227 passed, 1 skipped, 0 failed. Baseline: 1224 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- One medium finding, mitigated. Overall risk is low. See `security-report.md`.

## Run evidence

- Before the fix, forged list items of 100 KB inside a sticky map passed the update check.
- After the fix, the check refused `ContentString`, `ContentAny`, and `ContentBinary` items with `sticky holds list content`.
- `beforeSync` refused the forged update with `invalid-update`, and the log named the rule only.
- The board-model test failed on the old code and passes on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 0 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
