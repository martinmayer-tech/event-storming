# Changelog (0000128-clean-clone-baseline-install, 18 DEC 2026)

**Feature:** Clean-clone baseline install
**Version:** 0.24.80
**PR:** [#129](https://github.com/martinmayer-tech/event-storming/pull/129). The north-star skill sets the link in its post-merge commit.

## What changed

- `baselineCommand` in `product.yml` runs `pnpm install --frozen-lockfile && pnpm test` (ADR-0143).
- `src/e2e/repo/baseline-command.test.ts` guards the command.
- `docs/decisions-index.md` drops its Status column to stay under the 800-word limit.

## Why

The clean clone holds no `node_modules`, so the P0 baseline failed there. Earlier runs fell back to the working tree.

## Deviations

- The decisions index lost its Status column. Each ADR states its status in its front matter.

## Validation results

- Clean-clone full suite: 1,183 passed, 0 failed.
- Lint and typecheck pass. Security review: one low finding, mitigated.

## Skipped phases

None
