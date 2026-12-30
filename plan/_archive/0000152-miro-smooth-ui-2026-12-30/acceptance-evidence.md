# Acceptance Evidence - 0000152-miro-smooth-ui

1. Checks: eslint exit 0 on sync-server and canvas-web, and types exit 0 in five packages. Tests passed: sync-server 640 with 125 skipped, and canvas-web 945 of 946. The one failure is a flaky snapshots test that passed three runs alone. Self-corrections: 9.
2. Security: no open finding. See `security-report.md`.
3. Execution: alice adds three board tokens and rotates one with a 30-day lifetime. The old secret then gets 401, and the fresh one gets 200. An expired row reads **Expired** with its date and offers **Regenerate**, which issues a working secret.
4. Search evidence: `token-renewal.spec.ts` rotates and regenerates in the Share panel, with axe-core on each open form. `token-renewal.test.tsx` covers the badges, both forms, Remove, and the limit refusal.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: 0000152 adds no code. ADR-0211 lists each of its points with the ADR and the tests that hold it.

## 0000152 evidence

| Point of the entry | Status | Evidence |
|---|---|---|
| The canvas fills the window, with a floating rail, a slim top bar, and side panels | Built by 0000163 to 0000168 | ADR-0183 and ADR-0186. `board-chrome.test.tsx` AC-1 to AC-11 and `board-chrome.spec.ts` with axe-core. Screenshot `goal20-b5-board-chrome.png`. |
| People create and edit stickies on the board, and Tab adds the next sticky to the right | Built | ADR-0184. `edit-in-place.test.tsx` AC-5 and `edit-in-place.spec.ts`. Screenshot `goal20-b5-edit-in-place.png`. |
| Canvases get a name, and a home page lists the canvases a person can open | Built | ADR-0181. `CanvasName.tsx` sets the tab title from the name. `canvas-home.test.tsx` and `home.spec.ts`. Screenshot `goal20-b5-home.png`. |
| Every feature, the sticky colours and shapes, and the quality bar stay | Held | ADR-0179 and ADR-0027. The axe-core scans and the performance gate run in CI. |

The Stickies panel form keeps X and Y as the fallback of ADR-0184. It starts closed, and the board is the way to add and edit a sticky.
