# Execution Plan - Production voice relay

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000033-turn-production
**Version:** 0.24.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-production-override.md](requirements/req-001-production-override.md) | A Compose override runs coturn with the deployment's secret, certificate, and public address |
| [req-002-required-settings.md](requirements/req-002-required-settings.md) | A missing TURN setting stops Compose before any container starts |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Default values for the five TURN settings in the override | 0 | REQ-002 AC-1 unit test |
| NFR-002 | Security | Private, loopback, link-local, and shared ranges that coturn may relay to | 0 of 10 | REQ-001 AC-2 unit test |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000033-turn-production |

## Data Model Summary

No data change. coturn keeps no state.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Env[Deployment settings] --> Override[compose.production.yml]
  Base[docker-compose.yml] --> Compose[docker compose]
  Override --> Compose
  Compose --> Coturn[coturn: TLS 5349, peer blocklist]
  Compose --> Sync[sync-server: TURN_URLS, TURN_SECRET]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Config change: `docker-compose.yml` | none. The base file stays as it is, so `src/e2e/auth/realm.test.ts:92` stays valid. | none |
| Config change: `src/e2e/vitest.config.ts` gains `deploy/**/*.test.ts` | none found | U1 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders | U2 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | `src/e2e/deploy/turn-production.test.ts` | U1 |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `25acfe4`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/coturn/compose.production.yml` | new | U1 |
| `src/e2e/deploy/turn-production.test.ts` | new | U1 |
| `src/e2e/vitest.config.ts` | d006896 | U1 |
| `docker-compose.yml` | b6fa8f4 | U1 (read only) |
| `README.md` | 25acfe4 | U2 |
| `src/e2e/component.yml` | 25acfe4 | U2 |
| `src/e2e/docs/test-coverage.md` | 25acfe4 | U2 |
| `docs/decisions-index.md` | 25acfe4 | U2 |
| `docs/architecture-overview.md` | 25acfe4 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Override and test (Compose and e2e, REQ-001, REQ-002)

- `deploy/coturn/compose.production.yml`, and `src/e2e/deploy/turn-production.test.ts` with the flag, blocklist, and required-setting checks.
- P3 runs `docker compose config` for REQ-001 AC-3 and REQ-002 AC-2.

### U2 - Living docs

- `README.md`, the e2e manifest and coverage, `docs/decisions-index.md`, and `docs/architecture-overview.md`.
- `product.yml` moves to 0.24.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/coturn/compose.production.yml`, `src/e2e/deploy/turn-production.test.ts`, `src/e2e/vitest.config.ts` | 1 | U2 describes the U1 file | none |
| U2 | U1 | `README.md`, `docs/decisions-index.md`, `docs/architecture-overview.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 2 | Needs the U1 file | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The host has a public IPv4 address and a certificate. See A-001 in the risk register.
