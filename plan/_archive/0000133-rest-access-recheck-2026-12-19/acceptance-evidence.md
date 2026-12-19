# Acceptance Evidence - 0000133-rest-access-recheck

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,262 passed, 0 failed, 0 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. One medium finding, fixed.
3. Execution: after a token revocation, the branch refused the late write with 401 and stored nothing. `main` stored it with 201.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
