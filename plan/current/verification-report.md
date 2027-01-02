---
title: "Verification report - 0000245-rich-text"
summary: "How each acceptance criterion of bundle 5 ran, and what the run showed."
---
# Verification report - 0000245-rich-text

## What ran

- A throwaway stack, apart from the human's stack on 8080, 1234, and 5173:
  - Keycloak from `deploy/keycloak/` on port 18080, in the container `rc-kc`
  - the sync server in memory on port 1240
  - the built page under `vite preview` on port 5180, with the page headers
- Playwright in Chromium ran `src/e2e/tests/rich-content.spec.ts` with the older item, connector, navigation, edit, and chrome specs. All 20 tests passed.
- Three temporary scripts started a real sync server on a free port with locally signed tokens. They drove the MCP tools through the agent-mcp harness and sent HTTP requests. The link guard ran for real, against a loopback page and against `example.com`. The agent deleted the scripts after the runs.
- This Mac has no Firefox or WebKit build for Playwright. CI runs both.
- The agent stopped the stack and the containers after the checks.

## Per criterion

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 styles | Browser | verified | Ctrl+B in the editor wrapped the words in `**`, and the board drew the item |
| REQ-001 AC-2 no script | Browser, MCP | verified | Typed `<b>raw</b>` stayed text on the board and in `add_item`. No dialog opened |
| REQ-001 AC-3 search | MCP | verified | `search_board` for "bold" matched the text item, with the marks removed |
| REQ-002 AC-1 image upload | Browser, MCP | verified | The file input placed an image. `upload_file` returned `image/png`, 2 by 1 |
| REQ-002 AC-2 forged image | MCP, HTTP | verified | HTML sent as an image got `415 unsupported-type`. HTML sent as a file came back as `application/octet-stream`, attachment, `nosniff`, and `default-src 'none'; sandbox` |
| REQ-002 AC-3 size cap | HTTP | verified | A 10 MB plus 1 byte upload got 413 `file-too-large` |
| REQ-003 AC-1 preview | MCP | verified | `add_link` for `https://example.com/` gave the title "Example Domain" |
| REQ-003 AC-2 private address | MCP, browser | verified | `add_link` for a loopback page gave a bare card titled "127.0.0.1", and the page title never reached the board. The browser placed a card for an address the fetch can't reach |
| REQ-003 AC-3 redirect | none | not-verifiable | A live check needs a public host that redirects to a private one. `link-fetch.test.ts` covers it with a fake resolver |
| REQ-004 AC-1 type | Browser, MCP | verified | Typing in a cell and Tab moved to the next cell. `set_table_cells` kept `<script>x</script>` as cell text |
| REQ-004 AC-2 grow | Browser | verified | **Add row** gave the table a fourth row |
| REQ-004 AC-3 limits | HTTP, MCP | verified | A 51-row table got 400 `cells needs 1 to 50 rows`. A cell edit outside the table got 400 |
| REQ-005 AC-1 grid | Browser, MCP | verified | Three pasted lines became three stickies. `add_stickies_from_text` dropped the list marks and the blank line |
| REQ-005 AC-2 undo | Browser | verified | One Undo removed every pasted sticky |
| REQ-005 AC-3 phone | Browser | verified | At 375 by 812 the draw tool buttons shared one top, and the Paste panel worked |
| REQ-006 AC-1 upload | MCP | verified | `upload_file` placed an image item and a file item |
| REQ-006 AC-2 table | MCP | verified | `set_table_cells` wrote two cells and left the rest |
| REQ-006 AC-3 lines | MCP | verified | `add_stickies_from_text` returned "Alpha", "Beta", and "Gamma" |
