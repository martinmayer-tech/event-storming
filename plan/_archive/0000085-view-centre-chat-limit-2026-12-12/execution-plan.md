# Execution Plan - View centre chat limit

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000085-view-centre-chat-limit
**Version:** 0.24.40
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-view-centre-chat-limit.md](requirements/req-001-view-centre-chat-limit.md) | Every view centre the canvas allows is a valid chat and voice point |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Views whose centre fails `isChatPoint` | 0 | Viewport unit tests at both offset limits |

## API Summary

No route change. The browser calls the chat routes with a valid point.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/chat` | Send chat from the view centre | 0000085-view-centre-chat-limit |
| GET | `/api/v1/canvases/{canvasId}/chat` | List chat near the view centre | 0000085-view-centre-chat-limit |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| View | canvas-web | `x`, `y`, `scale` | held in the browser |

## Component Interactions

```mermaid
flowchart LR
  View[Viewport] --> Centre[viewCentre clamp]
  Centre --> Chat[ChatPanel]
  Centre --> Voice[voice]
  Chat --> Server[sync-server chat routes]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/viewport.test.ts` checks the view functions. A new case covers the clamp. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `9b68c04`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/viewport.ts` | de83ad8 | U1 |
| `src/canvas-web/src/StickyScene.tsx` | 676fb02 | U1 |
| `src/canvas-web/test/viewport.test.ts` | 678bc5e | U1 |
| `src/canvas-web/component.yml` | e34ea45 | U2 |
| `src/canvas-web/docs/interface-contract.md` | e34ea45 | U2 |
| `src/canvas-web/docs/test-coverage.md` | e34ea45 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - View centre clamp (canvas-web, REQ-001)

- Unit tests at both offset limits and at a near view, then the function and its use in the scene.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/viewport.ts`, `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/test/viewport.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The edge clamp is acceptable. See A-001 in the risk register.
