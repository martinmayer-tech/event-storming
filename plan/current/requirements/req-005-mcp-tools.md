# REQ-005: The MCP tools build a whole flow in one call

## Acceptance criteria

- AC-1: `add_stickies` takes lanes, frames, connectors, a lane and a key per sticky, and `pivotalLabel`.
- AC-2: `add_pivotal_event` adds a pivotal domain event with its label after a given event or at an x. `set_pivotal_label` renames a label.
- AC-3: `arrange_board` tidies the board through the arrange route.
- AC-4: the board summary lists each connector's ends, each hotspot's event, and the pivotal events in time order with their labels.
- AC-5: a board token on a team-only tool gets an error that names the team token and the Agent tokens page.
- AC-6: a path test builds lanes, connectors, and pivotal events in one batch over stdio with a board token and a web address.
