# Execution Plan - Web subject UTF-8 decode

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000104-web-subject-utf8-decode
**Version:** 0.24.59
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-web-subject-utf8-decode.md](requirements/req-001-web-subject-utf8-decode.md) | canvas-web reads the `sub` claim as UTF-8 |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Subjects that differ from the server's reading | 0 | Unit test |

## API Summary

No route change.

## Data Model Summary

No stored data changes. The local database name follows the decoded subject.

## Component Interactions

```mermaid
flowchart LR
  Token[Access token] --> Subject[subjectFromToken]
  Subject --> Name[databaseName]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/local-store.test.ts` reads an ASCII subject. It stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/canvas-web/test/local-store.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `19c41ff`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/localStore.ts` | d6e1264 | U1 |
| `src/canvas-web/test/local-store.test.ts` | d6e1264 | U1 |
| `src/canvas-web/docs/test-coverage.md` | 4f62a91 | U1 |
| `src/canvas-web/docs/interface-contract.md` | 4f62a91 | U2 |
| `src/canvas-web/docs/data-contract.md` | 25acfe4 | U2 |
| `src/canvas-web/component.yml` | 4f62a91 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Decode the subject as UTF-8 (canvas-web, REQ-001)

- The test, the decode fix, and the coverage count.

### U2 - Living docs

- The contracts, the manifest, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/localStore.ts`, `src/canvas-web/test/local-store.test.ts`, `src/canvas-web/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/data-contract.md`, `src/canvas-web/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No released user has a non-ASCII subject. See A-001 in the risk register.
