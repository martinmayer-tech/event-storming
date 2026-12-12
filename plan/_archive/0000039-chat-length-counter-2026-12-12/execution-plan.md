# Execution Plan - Chat length counter

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000039-chat-length-counter
**Version:** 0.23.3
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-length-counter.md](requirements/req-001-chat-length-counter.md) | The chat field shows the characters left, marks a draft over 500 invalid, and links its error |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Accessibility | New axe-core violations on the open chat panel | 0 | The existing axe spec and a browser run |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000039-chat-length-counter |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Field[chat field] -->|draft| Counter[length counter]
  Counter -->|over 500| Invalid[aria-invalid]
  Field -->|Send| Check[normaliseChatText]
  Check -->|null| Error[linked error]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/ChatPanel.tsx` | `src/canvas-web/test/chat-panel.test.tsx` | U1 |
| Output change: the chat field description | `src/e2e/tests/chat.spec.ts`, `src/e2e/tests/a11y.spec.ts` read the panel | U1 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `e235f3a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/ChatPanel.tsx` | d006e94 | U1 |
| `src/canvas-web/test/chat-panel.test.tsx` | d006e94 | U1 |
| `src/canvas-web/src/styles.css` | aa848d0 | U1 |
| `src/canvas-web/component.yml` | a7b4b8c | U2 |
| `src/canvas-web/docs/interface-contract.md` | 25acfe4 | U2 |
| `src/canvas-web/docs/test-coverage.md` | a7b4b8c | U2 |
| `docs/decisions-index.md` | e235f3a | U2 |
| `docs/component-registry.md` | e235f3a | U2 |
| `docs/dependency-graph.md` | e235f3a | U2 |
| `docs/architecture-overview.md` | e235f3a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Chat length counter (canvas-web, REQ-001)

- The counter, the invalid state, and the description ids in `ChatPanel`, with a style for the counter.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/test/chat-panel.test.tsx`, `src/canvas-web/src/styles.css` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A counter outside a live region is enough. See A-001 in the risk register.
