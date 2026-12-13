---
title: "Acceptance Evidence - 0000098-long-username-kept"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000098-long-username-kept

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/auth.test.ts:117`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1199 passed, 1 skipped, 0 failed. Baseline: 1198 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With the old code, 256 letters and 128 emoji each read "Person owner-su" in presence.
- With the new code, each reads its first 64 code points.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 1 cycle, 8 edits. The pass moved 2 cites off the wrong item, and the agent placed them again. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
