# Execution Plan - Long username kept

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000098-long-username-kept
**Version:** 0.24.53
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-long-username-kept.md](requirements/req-001-long-username-kept.md) | A long username still names the person |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Usernames under the token cap that fall back to "Person" | 0 | Verifier test and probe |

## API Summary

No route change. Presence names change for long usernames only.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Token[Bearer token] --> Verify[createTokenVerifier]
  Verify -->|username, any length| Name[personName, 64 code points]
  Name --> Presence[Presence and REST context]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test signs a username over 255 units. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `4f62a91`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/auth.ts` | d6e1264 | U1 |
| `src/sync-server/test/auth.test.ts` | d6e1264 | U1 |
| `src/sync-server/src/presence.ts` | 723a004 | U1 |
| `src/sync-server/component.yml` | 5d6c583 | U2 |
| `src/sync-server/docs/interface-contract.md` | 5d6c583 | U2 |
| `src/sync-server/docs/test-coverage.md` | 5d6c583 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Keep a long username (sync-server, REQ-001)

- A long-claim test, then the verifier change.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/auth.ts`, `src/sync-server/src/presence.ts`, `src/sync-server/test/auth.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/api-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No caller relies on a username of at most 255 units. See A-001 in the risk register.
