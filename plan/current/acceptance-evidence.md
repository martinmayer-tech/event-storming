---
title: "Acceptance Evidence - 0000118-presence-refused-call"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000118-presence-refused-call

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/presence-history-api.test.ts:131`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1237 passed, 1 skipped, 0 failed. Baseline: 1 database test failed during an overlapping run and passed twice alone. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- One low finding, mitigated. Overall risk is low. See `security-report.md`.

## Run evidence

- Before the fix, a viewer agent refused with 403 appeared in presence.
- After the fix, the same call got 403 `forbidden`, and presence listed the owner only.
- The API test failed on the old code and passes on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
