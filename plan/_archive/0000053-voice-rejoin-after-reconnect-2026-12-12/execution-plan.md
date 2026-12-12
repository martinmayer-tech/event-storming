# Execution Plan - Voice rejoin after reconnect

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000053-voice-rejoin-after-reconnect
**Version:** 0.24.8
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-voice-rejoin.md](requirements/req-001-voice-rejoin.md) | Voice joins again after a reconnect |
| [req-002-voice-stop.md](requirements/req-002-voice-stop.md) | Voice ends when the session stops |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Voice relink after the canvas link returns | within 10 s, as ADR-0036 sets | Browser check with a cut link |
| NFR-002 | Privacy | Open microphone tracks after a stop | 0 | Manager test |

## API Summary

No route change. The voice messages stay as they are.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000053-voice-rejoin-after-reconnect |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Session[session.onStatus] -->|connected| Manager[Voice manager]
  Manager -->|voice-join| Server[sync-server voice]
  Server -->|voice-roster with self| Manager
  Session -->|stopped| Manager
  Manager -->|unavailable| Panel[VoicePanel]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/voice-manager.test.ts` builds the transport in `harness` | U1, U2 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join `voice-manager.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `702d966`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/voice.ts` | 7c201f5 | U1, U2 |
| `src/canvas-web/src/CanvasPage.tsx` | 702d966 | U1 |
| `src/canvas-web/test/voice-manager.test.ts` | 7c201f5 | U1, U2 |
| `src/canvas-web/component.yml` | 702d966 | U3 |
| `src/canvas-web/docs/interface-contract.md` | 702d966 | U3 |
| `src/canvas-web/docs/test-coverage.md` | 702d966 | U3 |
| `docs/decisions-index.md` | 702d966 | U3 |
| `docs/component-registry.md` | 702d966 | U3 |
| `docs/architecture-overview.md` | 702d966 | U3 |
| `docs/dependency-graph.md` | 702d966 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Rejoin on reconnect (canvas-web, REQ-001)

- Manager tests for the rejoin and the new `self`, then the status hook and the page wiring.

### U2 - End voice on a stop (canvas-web, REQ-002)

- A manager test for the stop, then the teardown.

### U3 - Living docs

- The canvas-web manifest, contract, and coverage, the registry, the overview, the graph, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/voice.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/voice-manager.test.ts` | 1 | U2 edits the same files | none |
| U2 | U1 | `src/canvas-web/src/voice.ts`, `src/canvas-web/test/voice-manager.test.ts` | 2 | Shares files with U1 | none |
| U3 | U2 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 3 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A repeat `voice-join` on a live socket keeps the same peer id. See A-001 in the risk register.
