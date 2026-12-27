---
title: "ADR 0187: Nineteenth goal book split"
summary: "The agent splits the book-based workshop goal into fourteen roadmap rows: workshop tools from the book first, then facilitator aids, then MCP tools for LLM sessions."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0187 - Nineteenth goal book split

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-27T16:48:55Z

## Context

The human set a nineteenth goal on 2026-12-27. A facilitator should run a full Big Picture workshop on the board, as the book "Introducing EventStorming" describes it. The agent read the book and compared it with the app. The app lacks the tools the book uses to structure a workshop and close it. The human chose to keep the teal octagon aggregate from ADR-0177. Row 0000170 already holds order 166 for the smooth board work.

## Decision

- 0000171 runs first. It turns hotspots purple, adds opportunity and value stickies to Big Picture, and lists problems with opportunities.
- 0000172 runs second. It adds multi-select, because later rows sort and move many stickies at once.
- 0000173 runs third. It adds pivotal events, the book's main way to sort a timeline.
- 0000174 runs fourth. It adds swimlanes, free labels, and frames, which move their contents.
- 0000175 runs fifth. It adds arrow voting with hidden votes and a reveal.
- 0000176 runs sixth. It rewrites the tutorial to the book's order, so it can teach the tools the earlier rows add.
- The human then widened the goal with the later items. 0000177 to 0000182 add facilitator controls, templates, walk-through progress, author colours and pins, glossary and wrap-up, and connectors.
- 0000183 and 0000184 run last. They extend the existing MCP server with bulk board-building tools and facilitation prompts. They come last so the tools cover every structure the earlier rows add.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Tutorial first | People learn the method sooner | It would teach tools that don't exist yet | The tutorial needs the tools to teach them |
| Voting before structure | The workshop close arrives sooner | A vote needs opportunities, and a good board needs structure | Notation and structure come first |
| A separate MCP server for LLM sessions | A clean surface | A second token flow and a second server to run | The existing agent MCP server already holds the token and canvas access |

## Consequences

**Positive:**
- Each row ships a workshop tool that the book describes.

**Negative:**
- Until 0000176 ships, the tutorial doesn't teach the new tools.
- The tutorial won't teach the tools from 0000177 to 0000182 until a later row updates it.

## Related ADRs

- ADR-0177 - related-to
- ADR-0178 - related-to
- ADR-0024 - related-to
