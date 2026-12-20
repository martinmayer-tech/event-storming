# Acceptance Evidence - 0000147-production-rehearsal

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,344 passed, 0 new failures, 0 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. One low finding remains. Clients can reach the public ports of coturn through coturn itself.
3. Execution: The production Compose files ran on a Linux host in CI, behind a TLS proxy, with two browsers in a voice call. No test ran on a public network.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
