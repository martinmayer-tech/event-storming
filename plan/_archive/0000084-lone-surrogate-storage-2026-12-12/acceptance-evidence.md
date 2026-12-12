---
title: "Acceptance Evidence - 0000084-lone-surrogate-storage"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000084-lone-surrogate-storage

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/tutorial-progress-api.test.ts:151`, AC-2 at `src/sync-server/test/agent-tokens.test.ts:203` on both stores. |
| Lint | pass after 1 fix |
| Typecheck | pass |
| Tests, clean clone | 1176 passed, 1 skipped, 0 failed. Baseline: 1173 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- On PostgreSQL, the old code answered the progress write with 500 and stored the token name as `bot\ufffd`.
- The new code answers both with 400 `invalid-body` and stores nothing.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0 on the 8 Markdown files. `docs-check.mjs check` exit code 0.
- The pass restored the export row wording and moved the ADR-0100 cite to the PostgreSQL row.
