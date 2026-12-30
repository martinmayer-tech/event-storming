# REQ-003: board-model builds the wrap-up report

Tests label it ADR-0208 in `report.test.ts`.

## Acceptance criteria

- AC-1: the report lists the domain events per lane in timeline order, and the stretches of the flow between pivotal events.
- AC-2: each hotspot and opportunity names its event, and open hotspots come first.
- AC-3: vote results show only after the reveal, and reactions hide while the facilitator hides them.
- AC-4: the Markdown report holds the wrap-up check, the format guide, the timeline, and the pivotal events. It also holds the hotspots, the opportunities, the votes, the reactions, and the glossary. Sticky text can't add Markdown.
- AC-5: the CSV holds one row per sticky, and a cell that would read as a formula gets a leading apostrophe.
