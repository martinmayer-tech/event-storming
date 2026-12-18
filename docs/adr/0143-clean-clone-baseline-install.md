---
title: "ADR 0143: Clean-clone baseline install"
summary: "The baseline command installs locked packages before it runs the suite."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0143 - Clean-clone baseline install

**Feature:** 0000128-clean-clone-baseline-install
**Decided by:** agent
**Date:** 2026-12-18T00:53:03Z

## Context

The P0 baseline runs `baselineCommand` in a clean clone. The clone has no `node_modules`, so `pnpm test` fails there. Runs 0000064, 0000125, and 0000127 fell back to the working tree.

## Decision

- `baselineCommand` becomes `pnpm install --frozen-lockfile && pnpm test`. The install matches the CI step.
- A repo test in `src/e2e/repo/` checks the command. This amends the `baselineCommand` line of ADR-0004.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Install in `clean-clone-test.mjs` | Every repo gains it | The pack would guess each package manager | Each repo knows its own install |
| Link the working-tree `node_modules` | No install time | Hides a stale or missing lockfile entry | The baseline would not match CI |

## Consequences

**Positive:**
- The baseline measures committed files, as CI does.

**Negative:**
- Each baseline spends time on the install.
