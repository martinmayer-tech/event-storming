---
title: "Acceptance Evidence - 0000093-progress-length-unit"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000093-progress-length-unit

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/tutorial-progress-api.test.ts:178`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1194 passed, 1 skipped, 0 failed. The first baseline run failed 1 test while local tests shared the database. See `baseline-failures.md`. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With the old code, a step id of 40 emoji and an event name of 20 emoji each got 400 `invalid-body`.
- With the new code, both get 204, and a GET reads them back.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0 on the 9 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
