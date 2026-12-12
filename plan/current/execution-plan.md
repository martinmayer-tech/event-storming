# Execution Plan - Canvas file round trip

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000047-canvas-file-round-trip
**Version:** 0.24.5
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-canvas-file-round-trip.md](requirements/req-001-canvas-file-round-trip.md) | Export downloads in every browser, and import accepts every exported file |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Exported files within the import limits that import refuses | 0 | Controls tests and a browser round trip |
| NFR-002 | Security | Largest file the page reads before the character check | 15 MiB | Controls test |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000047-canvas-file-round-trip |

## Data Model Summary

No data change. The file format stays at version 2.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Export[Export JSON] -->|link in document| Download[Browser download]
  Export -->|revoke after 40 s| URL[Object URL]
  File[Chosen file] -->|size up to 15 MiB| Read[file.text]
  Read -->|5 MiB characters| Parse[parseCanvasJson]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/CanvasJsonControls.tsx` export | `src/canvas-web/test/canvas-json-controls.test.tsx:65` expects an immediate revoke | U1 |
| Behaviour change: the import size check | `src/canvas-web/test/canvas-json-controls.test.tsx:138` uses a 5 MiB + 1 byte file | U1 |
| Output change: none | `src/e2e/tests/json-exchange.spec.ts` waits for the download event, unchanged | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join `src/canvas-web/test/canvas-json-controls.test.tsx`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3996125`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/CanvasJsonControls.tsx` | d006896 | U1 |
| `src/canvas-web/test/canvas-json-controls.test.tsx` | d0c135f | U1 |
| `src/canvas-web/component.yml` | 3996125 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 3996125 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 3996125 | U2 |
| `docs/decisions-index.md` | 3996125 | U2 |
| `docs/component-registry.md` | 3996125 | U2 |
| `docs/dependency-graph.md` | 3996125 | U2 |
| `docs/architecture-overview.md` | 3996125 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Canvas file round trip (canvas-web, REQ-001)

- The export link and URL lifetime, and the byte-aware pre-check, with controls tests.

### U2 - Living docs

- The canvas-web manifest, interface contract, and coverage, and the overview docs.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/CanvasJsonControls.tsx`, `src/canvas-web/test/canvas-json-controls.test.tsx` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- 40 s covers the slowest browser download start. See A-001 in the risk register.
