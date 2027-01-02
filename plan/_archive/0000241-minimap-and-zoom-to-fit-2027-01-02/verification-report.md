---
title: "Verification report - 0000241-minimap-and-zoom-to-fit"
summary: "How each acceptance criterion of bundle 4 ran, and what the run showed."
---
# Verification report - 0000241-minimap-and-zoom-to-fit

## What ran

- A throwaway stack, apart from the human's stack on 8080, 1234, and 5173:
  - Keycloak 26.4 from `deploy/keycloak/` on port 18080, in the container `es-kc-241`
  - the sync server in memory on port 1240
  - the built page under `vite preview` on port 5180, with the page headers
- Playwright in Chromium ran `src/e2e/tests/navigation-organisation.spec.ts`, `board-chrome.spec.ts`, and `icon-buttons.spec.ts` through a scratch config. All 7 tests passed.
- A temporary spec made HTTP requests as the test user `alice`. It also drove the Find panel, then ran the MCP server over stdio with an editor agent token. The agent deleted the spec after the run.
- This Mac has no Firefox or WebKit build for Playwright. CI runs both.
- The agent stopped the stack and removed the container after the checks.

## Per criterion

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: fit takes items | Browser | verified | With a sticky near the origin and a far shape, **Zoom to fit** moved the zoom level off 100%. |
| REQ-001 AC-2: fit the selection | Browser | verified | With the far shape selected, Shift+2 brought the zoom level to 100%. |
| REQ-001 AC-3: keys stay out of fields | Browser | verified | Shift+1 in the search field typed `!` into it, and the zoom level stayed at 100%. |
| REQ-002 AC-1: map shows the board | Browser | verified | The minimap canvas showed on a desktop with the stickies and a shape on the board. `minimap.test.tsx` checks the boxes and the view box. |
| REQ-002 AC-2: press to jump | Browser | verified | A press near the minimap's bottom-right corner moved the view. |
| REQ-002 AC-3: phone start | Browser | verified | On a 390 by 844 viewport the minimap started hidden, and **Minimap** showed it. |
| REQ-003 AC-1: grow with keys | Browser | verified | Tab, Tab, and Enter on a central topic added a child and two grandchildren. |
| REQ-003 AC-2: layout on edit | Unit test | unverified (docs only) | No browser run grew a topic to three lines. `mind-map.test.ts` checks that the sibling moves clear. |
| REQ-003 AC-3: refusal | HTTP | verified | `POST /items` with a topic whose parent is `not-a-uuid` answered 400 `invalid-item`. The update path rests on `mind-map.test.ts`. |
| REQ-004 AC-1: find across kinds | HTTP | verified | `GET /search?q=order` answered 4 matches, a sticky, a sticky, a shape, and a frame, top to bottom. The board held one more sticky, "Place order", from the setup. |
| REQ-004 AC-2: step | Browser | verified | With those matches, Enter twice in the Find panel read "3 of 4". |
| REQ-004 AC-3: accents | HTTP | verified | `GET /search?q=cafe` matched the sticky "Café opened". |
| REQ-005 AC-1: tag and filter | Browser | verified | A shape tagged `risk` showed under the **risk** filter, and the filter dimmed the rest. |
| REQ-005 AC-2: cap | HTTP | verified | `PATCH` with 11 tags on a sticky answered 400 `invalid-sticky`. |
| REQ-005 AC-3: case | HTTP | verified | `PATCH` with `Risk` and `risk` kept one tag. `GET /tags` then listed `Risk` with count 1. |
| REQ-006 AC-1: search route | MCP | verified | `tools/list` held 59 tools. `search_board` with "payment" answered one match with the sticky id and its box. |
| REQ-006 AC-2: tags | MCP | verified | `update_item` set `risk` on a shape, and `list_tags` answered `risk` with count 1. |
| REQ-006 AC-3: topics | MCP | verified | `add_item` with a topic and its parent answered the topic at x 986, y 403, right of its root. |

## Other observations

- `search_board` with no query and no tag answered `400 query-or-tag-required`.
- The security review found that tag names let direction controls through. Commit 7e9752af now refuses them, as connector labels do.
