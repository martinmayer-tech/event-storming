---
title: "ADR 0207: Workshop formats that guide the work"
summary: "Each workshop format guides people and agents with its own steps, grammar legend, and hints from board data. A Guide panel offers the next format once every step is done, and only a person switches it. A kind outside the format shows a soft note and is never refused."
status: "accepted"
component: "board-model"
version: "0.1.0"
---
# ADR-0207 - Workshop formats that guide the work

**Decided by:** the human asked on 2026-12-30 why the workshop format is a mode at all, and asked each format to guide the work. The agent chose the design.
**Date:** 2026-12-30

## Context

ADR-0198 made Big Picture, Process Modelling, and Software Design workshop formats. The format filtered the add palette, changed the tutorial steps, and named itself in the board summary. Nothing else changed. Agents could add any kind in any format, and a switch of format showed no visible change. The method treats the three formats as different workshops, each with its own questions and outcomes.

ADR-0191 gave Big Picture nine facilitator steps in the workshop root. ADR-0193 added a wrap-up check of events, hotspots, and external systems. Neither covered the two later formats.

## Decision

### One guide per format in board-model

- `formatGuide.ts` holds the guide of each format. The app, the board summary, and the MCP server read the same guide.
- `formatSteps(format)` lists the steps of a format.
  - Big Picture reuses six of the `WORKSHOP_STEPS` with their names and hints, from chaotic exploration to the vote. Kick-off, the reverse narrative, and the wrap-up leave no mark on the board, so the guide leaves them out.
  - Process Modelling has five steps: pick a flow, a command before each event, who or what acts, read models, and policies.
  - Software Design has three steps: find aggregates, bounded contexts, and aggregate rules.
- `FORMAT_GRAMMAR` holds each format's kinds in reading order, and `FORMAT_GRAMMAR_TEXT` reads it as a sentence. Software Design reads actor, command, aggregate, domain event, and policy. `grammarLine` writes the kind ids with arrows for agents.

### Checks, ticks, and hints from board data

- Each step has a check on board data, so the guide marks it met without a tick.
  - Chaotic exploration needs 10 events (`GUIDE_FIRST_EVENTS`). The timeline step needs a pivotal event. The vote step needs a revealed vote.
  - A Process Modelling or Software Design step needs its kind on the board and no gap left in its hint.
- Two stickies pair when a connector joins them or an event link holds (ADR-0202). They also pair within 400 pixels (`GUIDE_NEAR_RADIUS`), as the board summary reads them. A grid keeps the pairing fast on a full board.
- The hints count the gaps, such as "12 events have no command" or "3 policies lead to no command". Every format also counts the stickies outside its kinds. A label is board structure, so it fits every format.
- A board carried over from Big Picture can hold far more events than one flow needs, so a strict check may stay unmet. The owner may tick any step done. The ticks live in a new `guideDone` key of the workshop root: a list of distinct step ids. The update check accepts only known ids, and only an owner changes the workshop root (ADR-0191).
- A step counts as done when its check holds or the owner ticked it. Once every step counts as done, the guide names the next format in method order. Software Design has no next format.

### The Guide panel

- A **Guide** dock button shows the progress, such as "3/6". A screen reader hears it as, for example, "Big Picture, 3 of 6 steps done". It opens and hides a side panel with the focus rules of every panel. Escape closes it and gives focus back.
- The panel heading names the format, such as "Big Picture guide". The panel shows the next format offer first, then the grammar legend, the steps, and the hints.
- The legend is an ordered list of kinds with their swatches. CSS draws the arrows between items and hides them from screen readers, which hear the list order and the grammar sentence instead.
- Each step shows Met, Ticked, or To do, with an icon and a word, so colour is never the only sign. The owner gets a **Mark done** checkbox on each step that its check has not met.
- Once every step counts as done, the panel reads, for example, "You have finished every Big Picture step. Process Modelling comes next." An owner or editor gets **Switch to Process Modelling**. Only that press, or the format switch in the top bar, changes the format. A viewer sees the offer with no button.

### Soft warnings

- A selected sticky of a kind outside the format shows "Not in Big Picture" beside its kind in the edit menu. The kind picker names the note to a screen reader. Nothing refuses or changes the sticky.
- `add_sticky` and `add_stickies` land every sticky, then read the format. When a kind falls outside it, the answer adds a `formatNote`, such as "2 stickies are outside the Big Picture kinds: command, policy. They landed.". A format that cannot be read gives no note, so the write never fails for it.

### Agents follow the format

- The board summary gives the guide near its top. It lists the format, its kinds, its grammar, each step as met, ticked, or to do, the hints, and the next format. It tells the agent to suggest the next format and to call `set_format` only when a person chooses it. The wrap-up line names the 100 to 200 event target only on a Big Picture board.
- The method guide covers all three formats with their kinds, grammar, and steps, and states the format rule.
- Every prompt carries the format rule. Three prompts join them: `follow_format`, `process_modelling`, and `software_design`.
- The `add_sticky`, `add_stickies`, and `set_format` descriptions name the format rule.

### What stays

- The stored format key, the format routes, and their bodies stay as ADR-0198 set them.
- The workshop route gains `guideDone`, an added field. No route changes otherwise.

## Alternatives

- A parallel step system for every format would duplicate the facilitator steps of ADR-0191. The guide reuses them for Big Picture instead.
- Ticks alone would leave the guide unaware of the board. Checks alone would never complete on a large board. The guide uses both.
- Each person's own ticks would split one workshop into many. One list in the workshop root gives everyone the same guide, as `askedMissing` does (ADR-0193).
- Refusing a kind outside the format would block a group that thinks ahead. The method allows it, so the app only notes it.
- Switching the format once the group finishes the steps would surprise the people in the room. The guide only offers it.
- The REST API could return the hints too. The MCP server already reads every part the guide needs, so the API stays unchanged and the guide stays in one place.

## Consequences

- People and agents see the same steps, grammar, and hints in each format, and the format now changes the work.
- A large board may show long hint counts in Process Modelling and Software Design. The owner's ticks let the group move on.
- Pairing by distance can pair stickies that belong apart, as the summary already does. A connector or an event link makes a pairing exact.
- `add_sticky` and `add_stickies` make one more read of the format after each write.
