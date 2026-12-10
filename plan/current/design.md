# Design - 0000010-pain-points-tech-notes

## Feature
- Problem: the north star asks that pain points use hotspots, that technology notes attach to elements, and that canvases follow EventStorming phases. None of the three works yet.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000009, 0000014, and 0000016)
- Feature ID: 0000010-pain-points-tech-notes
- Discovery: see `plan/current/discovery.md`
- Version: 0.10.0 (minor bump from 0.9.0, additive schema and routes)

## Product Layer
- User stories:
  - US-001: As a facilitator, I set the canvas phase, so that the palette offers the sticky kinds of that phase
  - US-002: As a collaborator, I list every hotspot in a pain points panel and go to one, so that I review the pain points
  - US-003: As a collaborator, I attach a technology note to a sticky, so that the map records the technology behind it
  - US-004: As an agent, I read and set the phase, list hotspots, and read and write notes through the REST API
  - US-005: As an agent, I do the same through MCP tools, so that I need no HTTP code
- Acceptance criteria confirmed: 5 stories at brief level. P1 expands each story.
- Constraints: ADR-0003, ADR-0007, ADR-0020, ADR-0021, ADR-0022
- Integrations: the Yjs protocol, the agent REST API, and the MCP server

## Architecture Layer
- Latency target: a phase change reaches another browser with p95 below 200 ms on a local run.
- Availability target: no change. The phase and notes live in the canvas document.
- Scalability target: one note of at most 500 characters per sticky, the same limit as the text.
- Security:
  - The server schema check covers the new `note` field and the new `canvas` root, as for every other field (ADR-0020).
  - A viewer cannot change the phase or a note, in Yjs or REST.
  - The browser renders notes as text, never as HTML. MCP results carry notes under the untrusted-data note.
  - Data classification: internal.
- Data privacy: no new personal data.
- Observability: no change.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript on Node 22, Yjs 13.6, Hocuspocus 4.10, React 19, PixiJS 8, MCP SDK 1.32.2 / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - board-model: an optional `note` on stickies, a `canvas` Yjs root with `phase`, `PHASES` and the kinds of each phase, and canvas file version 2. The parser reads versions 1 and 2.
  - sync-server: schema checks for `note` and the `canvas` root, `note` in sticky bodies, a `kind` query on `GET /stickies`, and `GET` and `PUT /phase`
  - canvas-web: a phase selector, a phase-aware palette and legend, and a pain points panel
  - canvas-web notes: a note field in the edit form, and a note marker on each sticky
  - agent-mcp: tools `get_phase` and `set_phase`, a `kind` input on `list_stickies`, and `note` on the sticky tools
  - e2e: a browser test of the three features
- Phases and kinds:
  - Big Picture: domain event, hotspot, actor, external system
  - Process Modelling: the Big Picture kinds plus command, policy, read model
  - Software Design: every kind, which adds aggregate
- A canvas with no phase reads as Big Picture. The phase guides the palette and legend only. It never refuses a kind.
- Dependency order: board-model, then sync-server, then canvas-web and agent-mcp, then e2e.
- Data ownership: sync-server owns the canvas document. No SQL change.
- Deployment: no change.
- API versioning: the new route and fields join `/api/v1`. The change adds and breaks nothing.

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- src/agent-mcp/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In:
  - Three phases, a phase selector, and a phase-aware palette and legend
  - A pain points panel that lists hotspots and moves the view to one
  - One technology note per sticky, with a marker on the canvas
  - REST and MCP access to all three
- Out: phase rules that refuse a kind, notes on non-sticky elements, and hotspot voting
- Deferred: phase changes in the event stream and history

## Assumptions
- Three phases match eventstorming.com guidance for this tool - impact if wrong: a later row adds phases to `PHASES`
- One note per sticky meets the need - impact if wrong: a later row turns `note` into a list

## Risks
- A 0.9.0 browser in an open tab meets a document with a `canvas` root: likelihood medium, impact low. Mitigation: old clients ignore unknown roots, and the server accepts them.
- A large note slows sticky rendering: likelihood low, impact low. Mitigation: the canvas shows a marker, not the note text.
- Notes carry prompt text to agents: likelihood medium, impact low. Mitigation: MCP results mark notes as untrusted data.

## Dependencies
- Upstream: rows 0000001 to 0000009
- Downstream: row 0000011 tests the new panel and selector for accessibility
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - canvas-phases | ravintio-implement | Schema root, selector, and palette |
| REQ-002 - pain-points-panel | ravintio-implement | Browser panel over hotspot stickies |
| REQ-003 - technology-notes | ravintio-implement | Schema field, edit form, and marker |
| REQ-004 - phase-notes-api | ravintio-implement | REST route, filter, and fields |
| REQ-005 - phase-notes-mcp | ravintio-implement | MCP tools and inputs |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 06:11 PM UTC
