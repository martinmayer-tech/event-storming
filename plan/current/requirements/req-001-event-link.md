# REQ-001: A batch sticky keeps its link to its event

## Acceptance criteria

- AC-1: a batch sticky with an `event` index stores the id of that event in its `event` field. The schema check allows only a sticky id there.
- AC-2: export and import keep the link, and every route that reads a sticky returns it.
- AC-3: the MCP summary names a hotspot's event and an opportunity's event by the link, while the sticky stays in that event's column.
- AC-4: Tidy up keeps a linked sticky with its event.
