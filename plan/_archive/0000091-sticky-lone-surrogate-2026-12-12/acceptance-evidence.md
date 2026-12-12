---
title: "Acceptance Evidence - 0000091-sticky-lone-surrogate"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000091-sticky-lone-surrogate

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/canvas-api.test.ts:448` and `src/board-model/test/schema.test.ts:335`. AC-2 at `src/board-model/test/canvas-json.test.ts:484`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1192 passed, 1 skipped, 0 failed. Baseline: 1188 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With the old code, a POST with a lone surrogate got 201, and a GET then read the replacement character.
- With the new code, the same POST gets 400 `invalid-sticky`.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 8 edits. Final `prose-check.mjs` exit code 0 on the 8 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
