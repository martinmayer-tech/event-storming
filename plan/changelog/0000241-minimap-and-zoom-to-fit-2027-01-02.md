# Changelog (0000241-minimap-and-zoom-to-fit, 02 Jan 2027)

**Feature:** Navigation and organisation: zoom to fit, a minimap, mind maps, search, and tags (0000241 to 0000244)
**Version:** 0.68.0
**PR:** [#290](https://github.com/martinmayer-tech/event-storming/pull/290). The north-star skill sets the link in its post-merge commit

## What changed

- **Zoom to fit** now shows every sticky, item, and frame. Shift+1 fits the board and Shift+2 fits the selection.
- A minimap in the corner draws the board and the view. A press on it moves the view there. The **Minimap** button hides or shows it, and a phone starts with it hidden.
- The **Mind map** tool starts a central topic. Tab adds a child and Enter adds a sibling, and the board lays the map out as it grows. A drag moves the whole map.
- **Find**, or Ctrl or Cmd with F, searches the text of stickies, notes, items, frames, lanes, connector labels, and tags. It ignores case and accents and steps through the matches.
- Stickies and items take up to 10 tags, shown as chips. A tag filter in the Find panel dims everything without that tag.
- Agents get `search_board` and `list_tags`. `add_item` and `update_item` take topics and tags, and `add_sticky` and `update_sticky` take tags. The sync server answers `GET /search` and `GET /tags`.
- The board image draws topics, their branches, and tag chips.
- ADR-0247 to ADR-0250 record the choices. Migration M-019 adds the optional tag and topic fields.

## Why

Goal 22 of the north star turns the board into a general whiteboard beside the EventStorming notation. Bundle 4 helps people and agents find their way around a large board and sort what is on it.

## Deviations

- Row 0000243 names comments as a search source. Comments arrive in bundle 6, and the search takes them as one more source then.
- The Find panel sat under an open side panel in the first browser run. It now sits above side panels.
- The security review found that tag names let direction controls through. The tag rule now matches the connector label rule.
- The Find panel opens from the top bar, so the phone tool rail gains no height (backlog 0000267).

## Validation results

- Unit and integration tests: 3,174 passed across the five packages.
- A Chromium browser spec covers zoom to fit, the minimap, a mind map grown by keys, search with a tag filter, and a phone.
- HTTP requests and the MCP server over stdio ran against a throwaway stack.
- CI runs the full suite and the Firefox and WebKit browsers.

## Live server

The live server runs 0.64.0 and refuses tags and topics. Update it with `deploy/server/update.sh` before anyone tags an item or grows a mind map.

## Skipped phases

None
