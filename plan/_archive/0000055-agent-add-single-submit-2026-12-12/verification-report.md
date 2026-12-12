---
title: "Verification Report - 0000055-agent-add-single-submit"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000055-agent-add-single-submit

## Started

- The Playwright web server, sync server, and Keycloak, as `playwright.config.ts` starts them.
- A scratch browser check: `alice` opens a new canvas as its owner and opens the Share panel. The check counts the issue and invite requests the page sends.
- The same check against the `origin/main` panel code, to show the defect.

## Run

1. Alice filled in "Summariser" and double clicked **Add agent**.
2. With the old code, the page sent 2 issue requests, and the token list showed 2 rows.
3. With the new code, the page sent 1 issue request. The list showed 1 row, and the section ended with `aria-busy="false"`.
4. With the new code, a double click on **Invite** sent 1 invite request.
5. The full Playwright suite ran afterwards. See the acceptance evidence for its result.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Panel test and browser check | verified | `share-panel.test.tsx:454`. Step 3. |
| REQ-001 AC-2 | Panel tests | verified | `share-panel.test.tsx:470` and `:483`. The browser check did not submit a second agent. |
| REQ-002 AC-1 | Panel test and browser check | verified | `share-panel.test.tsx:498`. Step 4. |
