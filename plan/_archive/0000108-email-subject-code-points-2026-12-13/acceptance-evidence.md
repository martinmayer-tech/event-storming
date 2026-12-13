---
title: "Acceptance Evidence - 0000108-email-subject-code-points"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000108-email-subject-code-points

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/api.test.ts:440`. AC-2 at `src/sync-server/test/auth.test.ts:129` and `src/canvas-web/test/local-store.test.ts:148`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1217 passed, 1 skipped, 0 failed. Baseline: 1214 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- A real sync server accepted an invite email of 135 code points with 200.
- A member path of 200 code points got 404, not `invalid-subject`.
- A token subject of 200 code points passed the token check and got 403 `not-member`.
- The new tests failed on the old code: 2 in sync-server, 1 in canvas-web.

## Search evidence

- No program reported missing.

## Docs edit pass

- 14 changed docs, 1 subagent, 1 cycle, 1 edit. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
