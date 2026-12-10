---
title: "Acceptance Evidence - 0000010-pain-points-tech-notes"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000010-pain-points-tech-notes

**Decision:** accepted by the agent. 15 criteria pass in the running software. One clause is not-verifiable with a reason. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. The run adds no library and changes no lockfile. |
| Semantic coverage | pass. Each of the 15 criteria maps to a test named by its criterion. |
| Lint | pass |
| Typecheck | pass in all five packages |
| Build | pass |
| Tests in a clean clone with PostgreSQL, end of P2 | pass. 792 passed and 1 skipped. |
| Tests in a clean clone with PostgreSQL, after the P3 fix | pass. 792 passed and 1 skipped. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline lists no failures. |

The run took 2 rework cycles. P2 added `note` to the event stream fields for REQ-004. P3 fixed security findings S-001 and S-002.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/board-model/test/phases.test.ts:72`, `:83` and `src/canvas-web/test/phase-select.test.tsx:96`, `:109` |
| REQ-001 AC-2 | `src/canvas-web/test/phase-select.test.tsx:129`, `:142`, `:175`, `:191`, `src/sync-server/test/phase-notes-api.test.ts:190`, and `src/e2e/tests/phases-notes.spec.ts:134` |
| REQ-001 AC-3 | `src/board-model/test/phases.test.ts:156` to `:202` and `src/sync-server/test/update-check.test.ts:303`, `:320` |
| REQ-002 AC-1 | `src/canvas-web/test/pain-points-panel.test.tsx:86` |
| REQ-002 AC-2 | `src/canvas-web/test/pain-points-panel.test.tsx:105`, `:145` |
| REQ-002 AC-3 | `src/canvas-web/test/pain-points-panel.test.tsx:156` and `src/e2e/tests/phases-notes.spec.ts:134` |
| REQ-003 AC-1 | `src/canvas-web/test/technology-note.test.tsx:71` to `:141` and `src/e2e/tests/phases-notes.spec.ts:134` |
| REQ-003 AC-2 | `src/board-model/test/sticky-note.test.ts:132`, `:143`, `:151` and `src/sync-server/test/update-check.test.ts:303`, `:320` |
| REQ-003 AC-3 | `src/board-model/test/sticky-note.test.ts:192` to `:289` and `src/sync-server/test/phase-notes-api.test.ts:295` |
| REQ-004 AC-1 | `src/sync-server/test/phase-notes-api.test.ts:117`, `:154` |
| REQ-004 AC-2 | `src/sync-server/test/phase-notes-api.test.ts:210` |
| REQ-004 AC-3 | `src/sync-server/test/phase-notes-api.test.ts:166`, `:247` and `src/sync-server/test/events.test.ts:338` |
| REQ-005 AC-1 | `src/agent-mcp/test/phase-tools.test.ts:180`, `:205` |
| REQ-005 AC-2 | `src/agent-mcp/test/phase-tools.test.ts:237` |
| REQ-005 AC-3 | `src/agent-mcp/test/phase-tools.test.ts:266` |

## Security

- No critical or high finding. The overall rating is low.
- P3 fixed S-001 (medium). The `get_changes` MCP tool now names notes in its untrusted-data warning.
- P3 fixed S-002 (low). The event stream now sends `note: ""` when an editor clears a note.
- S-003 (low) goes to backlog 0000019. A client that escapes non-ASCII text can push a full sticky past the 4096-byte body cap.
- S-004 (low) stays accepted. A phase change leaves no history entry, as the design defers phase history.

## Execution

- The agent ran the sync server against PostgreSQL 16 and Keycloak 26.4, with canvas-web, the MCP bin, and Playwright browsers.
- A phase change reached other browsers with p95 29.5 ms and 32.2 ms over 50 changes. The target is 200 ms.
- Forged phases, canvas keys, and notes each closed the socket with `invalid-update`, and the canvas stayed unchanged.
- Choosing an off-screen hotspot in the pain points panel centred the view on it.
- A note rendered as text in three browsers, and markup stayed literal.
- Export wrote file version 2 with the phase and notes. Import restored both. A version 1 file opened at Big Picture.
- The REST routes and MCP tools answered as the spec states, including each error case.
- No note text and no token appeared in the server log or in MCP output.
- Not-verifiable: the "passes in CI" clause of REQ-002 AC-3. No CI run exists for this feature before P4 opens the PR. The spec passed locally.
- Observation: the MCP server reports version 0.9.0. P4 sets 0.10.0 with the other version fields.

## Search evidence

No report named a missing program.

## Docs edit pass

- The pass reviewed 20 changed docs over 2 cycles and made 8 edits in 5 files.
- `prose-check.mjs` exited 0 on the changed docs. The P3 fix docs also pass.
