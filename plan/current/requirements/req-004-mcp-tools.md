# REQ-004: The MCP tools speak of formats and real pivotal events

## Acceptance criteria

- AC-1: `get_format` and `set_format` read and set the format. `get_phase` and `set_phase` still work, and their descriptions say "Deprecated".
- AC-2: `add_pivotal_event`, `add_stickies`, `update_sticky`, and `set_pivotal_label` accept an old label and drop its text, and say so.
- AC-3: the board summary names the format, lists pivotal events in order, and describes the spans between them.
- AC-4: the prompts and method guide ask for 4 or 5 real pivotal events and forbid events invented to mark a phase.
