---
title: "Acceptance Evidence - 0000083-email-lowercase-length"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000083-email-lowercase-length

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/api.test.ts:425`, AC-2 at `src/sync-server/test/access.test.ts:178` on both stores. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1173 passed, 1 skipped, 0 failed. Baseline: 1170 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- On PostgreSQL, the old code answered the invite with 500 and threw 23514 on the sign-in.
- The new code answers 400 `invalid-email`, and the sign-in claims the canvas with no error.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0 on the 8 Markdown files. `docs-check.mjs check` exit code 0.
- The pass restored 2 meanings that word trims had dropped: "when it differs" and the per-canvas history cap.
