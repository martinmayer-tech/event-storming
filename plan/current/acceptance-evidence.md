---
title: "Acceptance Evidence - 0000099-main-config-check-order"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000099-main-config-check-order

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/main.test.ts:93`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1200 passed, 1 skipped, 0 failed. Baseline: 1199 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With the old code, a start with a bad `TURN_URLS` and no `DATABASE_URL` wrote `turn-config-invalid`.
- With the new code, the same start writes `storage-unavailable`, as the contract states.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 4 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
