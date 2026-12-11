# Changelog (0000027-tutorial-eventstorming, 11 DEC 2026)

**Feature:** EventStorming session steps in the tutorial
**Version:** 0.18.0
**PR:** [#27](https://github.com/martinmayer-tech/event-storming/pull/27). The north-star skill sets the link in its post-merge commit.

## What changed

- The tutorial grows from 6 to 16 steps, grouped into sections: Big Picture, Process Modelling, Software Design, Technology, and Wrap-up.
- The panel shows the section name above each step title.
- Big Picture adds steps to arrange the timeline with two moves, add people and systems, and mark a hotspot.
- Process Modelling adds a phase step and steps for a command, a policy, and a read model.
- Software Design adds a phase step and an aggregate step.
- Technology asks for a technology note on any sticky.
- The canvas snapshot now records whether each sticky holds a note, never the note text.
- Stored progress moves to version 2 and keys on the step id. A version 1 index maps to the same step.
- ADR-0039 records the step list, the sections, the note flag, and the progress format.

## Why

The fourth goal asks the tutorial to teach a full EventStorming session, following eventstorming.com, by doing each step on a real canvas. Row 0000026 shipped the engine and chaotic exploration. This row adds the later stages of a session.

## Deviations

None.

## Validation results

- Chromium against a real sync server and Keycloak walked all 16 steps and showed each section.
- One move kept the arranging step open, and a second move completed it.
- Each kind step completed only on its own sticky kind.
- A note added through **Edit** completed the technology step. The stored entry held no note text.
- A version 1 entry at index 5 opened at step 16.
- A peer's hotspot completed the learner's step in the two-browser spec.
- axe-core found no serious or critical issue with the panel open.
- The clean clone passed 943 tests and skipped 1.

## Skipped phases

None.
