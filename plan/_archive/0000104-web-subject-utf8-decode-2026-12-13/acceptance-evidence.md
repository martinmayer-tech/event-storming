---
title: "Acceptance Evidence - 0000104-web-subject-utf8-decode"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000104-web-subject-utf8-decode

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/local-store.test.ts:136`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1205 passed, 1 skipped, 0 failed. Baseline: 1204 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- The module probe read "jösé", "用户-42", and 200 "é" characters back unchanged. Before the fix, it read Latin-1 text or null.
- The unit test failed on the old code and passes on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 4 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
