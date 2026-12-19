# Acceptance Evidence - 0000136-production-compose-split

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,298 passed, 0 new failures, 1 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. Two low findings remain, and the README covers both.
3. Execution: the production files started PostgreSQL and the sync server with no Keycloak. `/health` answered 200, and the development origin got 403.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
