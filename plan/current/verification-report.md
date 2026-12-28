# Verification Report - 0000173-pivotal-events

## Started

- Every Vitest suite, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own sync server on port 1240 and the built pages on port 5180. A local Playwright config drove them, and it stays out of git.
- `board-objects.spec.ts` passed in Chromium. `board-chrome`, `multi-select`, `book-notation`, `edit-in-place`, `smooth-board`, `pan-zoom`, `a11y`, `keyboard`, and `phases-notes` passed too, 15 tests in all.
- The first CI run failed 16 tutorial tests, because the open side column covered the wider dock. After the fix, `tutorial.spec.ts` passes here, but for the voice case that needs fake media.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: board-model objects, caps, pivotal flag, label kind, file lists | Vitest | verified | board-objects.test.ts, 19 cases, and the kind and phase tests |
| REQ-002: the update check and the 11 REST routes | Vitest | verified | board-objects-api.test.ts, 6 cases, and update-check.test.ts |
| REQ-003: the 11 MCP tools and the pivotal input | Vitest | verified | board-object-tools.test.ts, and the 27-tool list in bin, docs, and sticky tests |
| REQ-004: pivotal toggle, line, panel, culling, and redraw on change | Vitest and Playwright | verified | pivotal-events.test.tsx, 6 cases, and the pivotal step of the spec |
| REQ-005: rail tools, lanes, frames, labels, Structure panel, frames in a group | Vitest and Playwright | verified | lanes-frames.test.tsx, 10 cases, and the lane, frame, and label steps of the spec |
| REQ-006: connect, follow a drag, delete with undo, on-screen drawing | Vitest and Playwright | verified | connectors.test.tsx, 5 cases, and the connector step of the spec |
| REQ-007 AC-1: browser spec with axe-core | Playwright | verified | board-objects.spec.ts finds no serious or critical violation in the pivotal panel, the Structure panel, or the selection bar |
| REQ-007 AC-2: records | Review | verified | ADR-0190, the decisions index, the agent API guide, the contracts, the coverage counts, the versions, and the changelog |
| Render on change and the perf gate | Review and CI | verified locally by review | Each band, line, and arrow redraws only when its data or the culled area changes. The CI Performance gate measures the change. |
