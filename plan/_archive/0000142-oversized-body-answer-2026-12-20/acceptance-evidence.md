# Acceptance Evidence - 0000142-oversized-body-answer

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,329 passed, 0 new failures, 0 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. One low finding remains. A refused upload can use up to 32 MiB of traffic.
3. Execution: A Node client wrote whole bodies of 6 MiB to a running server and read the 400 answer each time. The same client got `EPIPE` before the fix.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
