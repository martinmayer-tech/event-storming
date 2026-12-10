# Acceptance evidence - 0000019 sticky body cap

## Checks

| Check | Result |
|-------|--------|
| Lint and typecheck | pass |
| Targeted tests, `src/sync-server/test/canvas-api.test.ts` | 19 passed, 1 skipped |
| Full suite with PostgreSQL | 841 passed, 0 failed, 1 skipped |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0.

## Security

Overall risk: low. No critical or high finding.

- S-001 (low, mitigated): the sticky routes read up to 8,192 bytes at `src/sync-server/src/canvasApi.ts:257`.
- S-002 (low, accepted): a sticky read can hold 8 KiB in memory. `readJsonBody` at `src/sync-server/src/api.ts:202` still stops at the cap.
- S-003 (informational): field checks still run after the read.

## Execution

| Criterion | Outcome |
|-----------|---------|
| AC-1: escaped text and note accepted | verified, 201 on `POST` of 6,059 bytes and 200 on `PATCH` of 6,024 bytes |
| AC-2: over 8,192 bytes refused | verified, 400 `body-too-large` at 8,392 bytes and nothing stored |
| AC-3: other routes keep 4,096 bytes | verified, 400 `body-too-large` at 4,097 bytes on the agent-token route |

Not verifiable: none. Missing programs: none.

## Docs edit pass

- Changed docs: ADR-0029, `docs/component-registry.md`, and `src/sync-server/docs/test-coverage.md`.
- Cycles: 1. Final `prose-check.mjs` exit code: 0.
