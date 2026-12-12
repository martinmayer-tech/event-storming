---
title: "Acceptance Evidence - 0000042-coturn-start-argument"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000042-coturn-start-argument

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 in `src/e2e/deploy/coturn-start.test.ts:30`, block "0000042 REQ-001". AC-2 rests on the service run. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1049 passed, 1 skipped, 0 failed. Baseline: 1047 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical or high finding. One low finding, mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: `docker compose config` rendered `-c` and `/dev/null` first in both coturn commands, with no `-n`.
- REQ-001 AC-2: the base coturn logged 0 errors and no missing configuration warning. It answered a STUN binding request with type `0x0101`.
- REQ-001 AC-2: coturn with the production override loaded a scratch TLS certificate, logged no error, and answered the same request.

## Search evidence

- No program reported missing.

## Docs edit pass

- 6 changed docs, 3 cycles, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
