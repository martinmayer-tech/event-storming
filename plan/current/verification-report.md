# Verification Report - 0000175-arrow-voting

## Started

- Every Vitest suite, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own sync server on port 1240 and the built pages on port 5180. A local Playwright config drove them, and it stays out of git.
- `workshop-running.spec.ts` and `tutorial.spec.ts` passed 8 of 8 in Chromium.
- `board-chrome`, `a11y`, `book-notation`, `icon-buttons`, `board-objects`, `multi-select`, and `smooth-board` passed too.
- `agents.spec.ts` failed 3 tests here, because it expects the sync server on port 1234, which another checkout holds. CI judges it on its own stack.
- The first run of the new spec failed on the axe target-size rule, at nine nodes. The step dots measured 10 px, and each is now a 24 px button.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: workshop, votes, pins, and people roots, the author and ticks, the tally, the progress, and the file | Vitest | verified | workshop.test.ts, 25 cases |
| REQ-002: writer rules, the self message, the people root, the follow relay, the REST author, and the workshop route | Vitest | verified | workshop-api.test.ts, 7 cases, and canvas-api.test.ts |
| REQ-003: `get_workshop` and the ticks on `update_sticky` | Vitest | verified | workshop-tools.test.ts, 5 cases, and the 28-tool list in bin, docs, phase, and sticky tests |
| Shared page hooks: self message, workshop store, badge keys, dock, and strip | Vitest | verified | workshop-hooks.test.tsx, 8 cases |
| REQ-004: start, reveal, and end a vote, cast and take back, hidden until the reveal, ranked after it | Vitest and Playwright | verified | arrow-voting.test.tsx, 9 cases, and the vote step of the spec |
| REQ-005: step strip, timer, follow-me, and the hotspot hold | Vitest and Playwright | verified | facilitator-controls.test.tsx, 10 cases, and the facilitation step of the spec |
| REQ-006: validated and resolved toggles, the open count, and the progress | Vitest and Playwright | verified | walkthrough-progress.test.tsx, 8 cases, and the tick and resolve steps of the spec |
| REQ-007: author strips, the colour switch, pins, and the people list | Vitest and Playwright | verified | authors-pins.test.tsx, 8 cases, and the pin step of the spec |
| REQ-008 AC-1: browser spec with axe-core | Playwright | verified | workshop-running.spec.ts finds no serious or critical violation in the Workshop panel, the open vote, or the resolved list |
| REQ-008 AC-2: layout at every tested width | Playwright | verified | The dock, the strip, and the **Tutorial** button stay clear at 1600, 1280, 1024, 900, 768, and 640 px |
| REQ-008 AC-3: records | Review | verified | ADR-0191, the decisions index, the agent API guide, the contracts, the coverage counts, the versions, and the changelog |
| Render on change and the perf gate | Review and CI | verified locally by review | Badges draw only for stickies on screen, and only when a sticky's badge key changes. The CI Performance gate measures the change. |
