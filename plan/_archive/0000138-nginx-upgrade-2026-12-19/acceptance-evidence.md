# Acceptance Evidence - 0000138-nginx-upgrade

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,302 passed, 0 new failures, 1 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. One low finding remains. The version needs a person to raise it.
3. Execution: the built image ran nginx 1.30.9 and served the page, an asset, and two deep links.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
