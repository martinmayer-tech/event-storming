# Acceptance Evidence - 0000135-signed-in-user-limits

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,287 passed, 0 new failures, 0 inherited. Self-correction cycles: 1.
2. Security: no critical or high finding. Three low findings remain, each with a bound.
3. Execution: REST calls on running servers. `main` took 20,001 stickies and 400 calls in a row. The branch refused the import with 409 and 103 calls with 429.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
