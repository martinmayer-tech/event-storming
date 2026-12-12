# Execution Plan - Sign-out failure

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000046-sign-out-failure
**Version:** 0.24.4
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-sign-out-failure.md](requirements/req-001-sign-out-failure.md) | A failed sign-out shows an alert and takes a retry |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Failed sign-outs with no alert | 0 | Menu tests and a browser run |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000046-sign-out-failure |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Press[Press Sign out] -->|pending| Menu[User menu]
  Press -->|run steps| SignOut[signOutInOrder]
  SignOut -->|reject| Menu
  Menu -->|alert and retry| Press
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/UserMenu.tsx` | `src/canvas-web/test/auth.test.tsx` | U1 |
| Output change: "Signing out" on press | `src/e2e/tests/access.spec.ts`, `src/e2e/tests/offline.spec.ts`, `src/e2e/tests/keyboard.spec.ts` press **Sign out** | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join `src/canvas-web/test/auth.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `9c6864e`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/UserMenu.tsx` | d006896 | U1 |
| `src/canvas-web/test/auth.test.tsx` | d6e1264 | U1 |
| `src/canvas-web/src/styles.css` | 2baedaf | U1 |
| `src/canvas-web/component.yml` | 9c6864e | U2 |
| `src/canvas-web/docs/interface-contract.md` | 9c6864e | U2 |
| `src/canvas-web/docs/test-coverage.md` | 9c6864e | U2 |
| `docs/decisions-index.md` | 9c6864e | U2 |
| `docs/component-registry.md` | 9c6864e | U2 |
| `docs/dependency-graph.md` | 9c6864e | U2 |
| `docs/architecture-overview.md` | 9c6864e | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Sign-out failure (canvas-web, REQ-001)

- The pending state, the alert, and the retry in the user menu, with tests over a held sign-out.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/UserMenu.tsx`, `src/canvas-web/test/auth.test.tsx`, `src/canvas-web/src/styles.css` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Each sign-out step tolerates a repeat. See A-001 in the risk register.
