---
title: "Acceptance Evidence - 0000068-reinvite-keeps-streams"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000068-reinvite-keeps-streams

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/access.test.ts:141`, AC-2 at `src/sync-server/test/api.test.ts:222`. REQ-002 AC-1 at `src/sync-server/test/events.test.ts:458`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1134 passed, 1 skipped, 0 failed. Baseline: 1130 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- One low finding, accepted. See `security-report.md`.

## Run evidence

- A same-role re-invite answered 200 and kept the agent event stream open. The old code closed it with 4401 while REST still answered 200.
- A role change to viewer kept the stream open. The old code closed it with 4401.
- A removal still closed the stream with 4401, and the next read gave 401 `access-lost`.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 5 edits, and 1 api-index row restored after it. Final `prose-check.mjs` exit code 0 on the markdown files. `docs-check.mjs check` exit code 0.
- `prose-check.mjs` fails `openapi.yaml` on `origin/main` too, because it reads YAML blocks as prose. The edited sentences stay under 25 words.
