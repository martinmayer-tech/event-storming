# Verification Report - 0000128-clean-clone-baseline-install

## Started

- No service. The target is a repo command, run through `clean-clone-test.mjs` on HEAD.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Install first | CLI: `node ravintio-north-star/scripts/baseline-command.mjs` | verified | Printed `pnpm install --frozen-lockfile && pnpm test`, exit 0 |
| AC-2: Clean clone passes | CLI: `clean-clone-test.mjs -- sh -c "$(baseline-command.mjs)"` on HEAD | verified | Exit 0. 1,183 tests passed, 0 failed, across 5 packages |
| Before the fix | CLI: the same run with `pnpm test` | verified | Exit 1. pnpm warned that `node_modules` is missing |
