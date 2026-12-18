# Execution Plan - Clean-clone baseline install

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000128-clean-clone-baseline-install
**Version:** 0.24.80
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-clean-clone-baseline-install.md](requirements/req-001-clean-clone-baseline-install.md) | The baseline command installs before it tests |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Clean-clone baseline exit code | 0 | `clean-clone-test.mjs` run |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  P0[P0 baseline] --> Clone[clean clone]
  Clone --> Install[pnpm install --frozen-lockfile]
  Install --> Suite[pnpm test]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/e2e/repo/baseline-command.test.ts`, matched by the `repo/**/*.test.ts` include in `src/e2e/vitest.config.ts` | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `26e5013`.

| File | Commit read | Unit |
|------|-------------|------|
| `product.yml` | 19e3a6b | U1 |
| `src/e2e/repo/baseline-command.test.ts` | new | U1 |
| `src/e2e/component.yml` | 0299092 | U2 |
| `src/e2e/docs/test-coverage.md` | 0299092 | U2 |
| `docs/adr/0004-workspace-and-ci-topology.md` | 26e5013 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Baseline command (e2e, REQ-001)

- The repo test, then the `product.yml` value.

### U2 - Living docs

- The e2e manifest, the coverage doc, and the ADR-0004 note.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `product.yml`, `src/e2e/repo/baseline-command.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md`, `docs/adr/0004-workspace-and-ci-topology.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The pnpm store holds the locked packages. See A-001 in the risk register.
