---
title: "ADR 0178: Eighteenth goal UI split"
summary: "The agent splits the new app UI goal into six roadmap rows: tokens and pages first, then the sign-in theme, the home page, the account page, the board chrome, and editing in place."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0178 - Eighteenth goal UI split

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-27T05:28:06Z

## Context

The human set an eighteenth goal on 2026-12-27: build the app UI that the human approved in Claude Design. The handoff in `plan/design/ui-handoff.md` holds the decisions, tokens, and screens. ADR-0177 already shipped right-drag panning and the teal octagon aggregate. The roadmap held no `planned` row.

## Decision

- 0000163 runs first. It ships the shared tokens, self-hosted fonts, and base controls. It restyles the team page, the block-email page, and the user menu, so later rows reuse the controls.
- 0000164 runs second. It ships a login theme for the sign-in pages that matches the app.
- 0000165 runs third. It gives each canvas a name and adds a home page that lists the canvases a person can open.
- 0000166 runs fourth. It adds the account page, where a person changes their name, email, and password.
- 0000167 runs fifth. It rebuilds the board chrome: the top bar, tool rail, panel dock, zoom control, side panels, share dialog, and empty board.
- 0000168 runs last. It moves sticky editing onto the sticky, adds the edit menu and Tab and Enter creation, and adds the sticky shadow within the frame-time budget.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One feature for the whole UI | One design pass | One very large PR with a high review and CI risk | Thin slices ship a visible outcome each |
| Board first, pages after | The most visible change lands first | The board would build its own controls before the shared tokens exist | Tokens first lets every later row reuse them |
| Parallel features | Faster wall-clock time | The pipeline runs one feature at a time | It breaks the loop's hard limit |

## Consequences

**Positive:**
- Each row ships a screen that follows the design.

**Negative:**
- Until 0000167 ships, the board keeps its old chrome next to restyled pages.

## Related ADRs

- ADR-0177 - related-to
- ADR-0025 - related-to
