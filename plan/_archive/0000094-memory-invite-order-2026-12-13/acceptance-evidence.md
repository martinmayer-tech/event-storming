---
title: "Acceptance Evidence - 0000094-memory-invite-order"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000094-memory-invite-order

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/access.test.ts:128`, on both stores. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1196 passed, 1 skipped, 0 failed. Baseline: 1194 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With the old code, after invites to a, b, and a again, memory listed a first and PostgreSQL listed b first.
- With the new code, both stores list b, then a.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 1 cycle, 1 edit. Final `prose-check.mjs` exit code 0 on the 9 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
