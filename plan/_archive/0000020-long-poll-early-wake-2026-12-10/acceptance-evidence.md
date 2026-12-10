# Acceptance evidence - 0000020 long poll early wake

## Checks

| Check | Result |
|-------|--------|
| Lint and typecheck, clean clone | pass |
| Targeted tests, `src/agent-mcp/test/change-feed.test.ts` and `changes-tool.test.ts` | 21 passed. `changes-tool.test.ts` passed 6 of 6 runs. |
| Full suite with PostgreSQL, clean clone | 843 passed, 0 failed, 1 skipped |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0.

## Security

Overall risk: low. No critical or high finding.

- S-001 (informational, mitigated): `wait` at `src/agent-mcp/src/changeFeed.ts:242` can arm a second timer. Each re-arm waits at least 1 ms.

## Execution

| Criterion | Outcome |
|-----------|---------|
| AC-1: a wait with no event lasts at least `waitMs` | verified, 200 waits of 20 ms on real timers, none early, shortest 20.116 ms |
| AC-2: an event still ends the wait at once | verified, a 5,000 ms wait returned after 50.7 ms with 1 event |

Not verifiable: none. Missing programs: none.

## Docs edit pass

- Changed docs: ADR-0030, the ADR-0022 Revision, `docs/agent-mcp.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, and the `agent-mcp` interface contract, quirks, and test coverage.
- Cycles: 1. Final `prose-check.mjs` exit code: 0.
