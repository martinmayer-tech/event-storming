# Acceptance Evidence - 0000137-coturn-upgrade

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,301 passed, 0 new failures, 1 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. Two low findings remain. One person can still use several credentials to pass the personal quota.
3. Execution: coturn 4.19.2 from the production files refused private and special-purpose peers, relayed to a public address, and reloaded a new certificate.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
