---
title: "Verification Report - 0000045-share-panel-fresh-list"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000045-share-panel-fresh-list

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in to a new canvas in two browsers, A and B.
2. Browser A opened **Share**, invited a viewer email, and closed the panel.
3. Browser B withdrew that invite.
4. Browser A held its next members request with `page.route`, reopened **Share**, and ran axe-core. Then it released the request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser and panel tests | verified | While the request waited, browser A showed "Loading members", no Members list, and no **Withdraw** button. After the release, the list showed without the withdrawn email. The failed load case rests on the panel test at `src/canvas-web/test/share-panel.test.tsx:359`. |
| REQ-001 AC-2 | Panel test | verified | The test answered the newer request first, then the older one. The panel kept the newer list. A browser cannot order two answers on demand, so the run used the test. |

axe-core found 0 serious or critical violations while "Loading members" showed.
