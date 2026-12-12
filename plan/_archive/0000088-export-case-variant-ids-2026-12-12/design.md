# Design - 0000088-export-case-variant-ids

## Feature
- Problem: a canvas that holds two sticky ids that differ only in case exports a file that import refuses.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000087)
- Feature ID: 0000088-export-case-variant-ids
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.4, and the product 0.24.43.

## Product Layer
- User stories:
  - US-001: As a canvas member, I can import every file that export gives me.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0063, ADR-0077, ADR-0082
- Integrations: the export route, MCP `export_canvas`, and the browser export

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (board-model)
- Components:
  - board-model: `exportCanvas` writes the first sticky per case-folded id, in `listStickies` order, as `findSticky` reaches it.
- Dependency order: board-model, then docs.
- Data ownership: export reads the canvas and writes nothing. The stored keys stay as they are.
- Deployment: unchanged
- API versioning: none. The file format stays at version 2.

## Component Paths
- src/board-model/
- docs/

## Scope
- In: the export of case-variant pairs, its test, and the docs that state it
- Out: renaming or merging stored case-variant keys, a destructive change (ADR-0077)
- Deferred: none

## Assumptions
- A case-variant pair comes only from an import before ADR-0077 or a raw Yjs write. Impact if wrong: none. Export handles every pair alike.

## Risks
- Export omits the later twin, so its content leaves the file: likelihood low, impact low. Mitigation: REST and MCP already reach only the first twin.

## Dependencies
- Upstream: ADR-0063, ADR-0077, ADR-0082
- Downstream: sync-server export route, agent-mcp `export_canvas`, canvas-web export
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - export-case-variant-ids | ravintio-implement | export fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 10:35 PM UTC
