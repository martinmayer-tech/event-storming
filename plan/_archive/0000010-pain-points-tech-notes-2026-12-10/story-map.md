---
title: "Story Map - 0000010-pain-points-tech-notes"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000010-pain-points-tech-notes

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Follow a phase | Open a new or 0.9.0 canvas and read the phase "Big Picture" | US-001 | REQ-001 |
| Follow a phase | Set the phase with the "Phase" selector in the toolbar | US-001 | REQ-001 |
| Follow a phase | See the phase change reach every other browser within 200 ms | US-001 | REQ-001 |
| Follow a phase | Pick a kind from a palette and legend that offer the kinds of the phase | US-001 | REQ-001 |
| Follow a phase | Keep editing a sticky whose kind lies outside the phase | US-001 | REQ-001 |
| Follow a phase | See the selector disabled as a viewer | US-001 | REQ-001 |
| Follow a phase | Get a write refused because its kind lies outside the phase | none | gap: out of scope |
| Follow a phase | Read phase changes in the history panel or the event stream | none | gap: out of scope |
| Review pain points | Open the pain points panel from the "Pain points" button | US-002 | REQ-002 |
| Review pain points | Read "No hotspots yet" on a canvas with no hotspot | US-002 | REQ-002 |
| Review pain points | Read every hotspot top to bottom, then left to right | US-002 | REQ-002 |
| Review pain points | Choose a hotspot and see the view centre on it | US-002 | REQ-002 |
| Review pain points | See a new or changed hotspot appear without a reload | US-002 | REQ-002 |
| Review pain points | Vote on hotspots to rank the pain points | none | gap: out of scope |
| Record technology | Write a technology note in the sticky edit form | US-003 | REQ-003 |
| Record technology | Clear a note by emptying the field | US-003 | REQ-003 |
| Record technology | See a "T" marker on each sticky with a note | US-003 | REQ-003 |
| Record technology | Hear the note in the sticky's accessible list item | US-003 | REQ-003 |
| Record technology | Keep notes and the phase through export and import | US-003 | REQ-003 |
| Record technology | Attach a note to an arrow or a group | none | gap: out of scope |
| Work as an agent over REST | Read and set the phase through `/phase` | US-004 | REQ-004 |
| Work as an agent over REST | List the hotspots with `?kind=hotspot` | US-004 | REQ-004 |
| Work as an agent over REST | Write and read a note through the sticky routes | US-004 | REQ-004 |
| Work as an agent over MCP | Call `get_phase` and `set_phase` | US-005 | REQ-005 |
| Work as an agent over MCP | Call `list_stickies` with a `kind` | US-005 | REQ-005 |
| Work as an agent over MCP | Pass a `note` to `add_sticky` and `update_sticky` | US-005 | REQ-005 |
| Work as an agent over MCP | Read the tool docs in `docs/agent-mcp.md` | US-005 | REQ-005 |
| Check the whole path | Watch phases, pain points, and notes work across two browsers | US-002 | REQ-002 |

## Gaps

- A write refused for a kind outside the phase: the brief puts phase rules that refuse a kind out of scope. The phase guides the palette only, so no agent write breaks.
- Phase changes in the history panel and the event stream: the brief defers them. `scope.md` lists them as deferred, with what they block.
- Hotspot voting: the brief puts voting out of scope. The north star asks for pain points, not their rank.
- Notes on arrows or groups: the brief puts them out of scope. Neither element exists yet.
