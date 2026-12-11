# Acceptance evidence - 0000023 MCP token renewal

## Checks

| Check | Result |
|-------|--------|
| Lint and typecheck | pass |
| Full suite with PostgreSQL, clean clone | 859 passed, 0 failed, 1 skipped |
| `src/agent-mcp` suite | 89 passed, with 13 new tests |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0.

## Security

Overall risk: low. No critical or high finding.

- S-001 (medium, mitigated): the refresh token is a long-lived secret. `docs/agent-mcp.md` tells the person to keep it in the host's secret store.
- S-002 (low, mitigated): the issuer follows the `https` or loopback rule in `src/agent-mcp/src/config.ts`.
- S-003 (low, accepted): the process trusts the token endpoint that the issuer's discovery document names.

## Execution

| Criterion | Outcome |
|-----------|---------|
| AC-1: renewal 60 s before `exp` | verified. Real Keycloak issued 2 renewals in a row. The userinfo endpoint accepted each new token. |
| AC-2: one renewal after 401 or a refused stream | verified. A real sync server refused a bad token. REST and the event stream renewed once and passed the token check. A dead refresh token kept `401 invalid-token`. |
| AC-3: all-or-none variables, nothing logged | verified. A partial set failed at start. No log line held a token. |

Not verifiable: none. Missing programs: none.

## Docs edit pass

- Changed docs: `docs/agent-mcp.md`, ADR-0034, the ADR-0022 revision, 4 system docs, and 3 `agent-mcp` docs.
- Edits: 8, in 4 docs. Cycles: 1. Final `prose-check.mjs` exit code: 0.
