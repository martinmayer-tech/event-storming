---
title: "Acceptance Evidence - 0000089-history-merge-kind"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000089-history-merge-kind

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/history.test.ts:374`. AC-2 at `:355` and `src/sync-server/test/history-store.test.ts:191`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1186 passed, 1 skipped, 0 failed. Baseline: 1184 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, the old merged entries kept the first kind after a kind change within 5 s.
- The new merged entries held the kind each sticky had after the change.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0 on the 7 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
