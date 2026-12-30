---
title: "ADR 0201: Twentieth goal backlog split"
summary: "The agent promotes the seven open backlog entries to roadmap rows, keeps each id, and ships them in five bundles: MCP gaps, images, print and report, snapshots, and the smooth UI check."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0201 - Twentieth goal backlog split

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-30T01:07:07Z

## Context

The human set a twentieth goal on 2026-12-30: clear the full open backlog. The backlog holds seven open entries. The human can't deploy yet, so every check runs locally or in CI. The roadmap held no `planned` row.

## Decision

- Each backlog entry becomes one roadmap row, and keeps its backlog id as the feature id, as ADR-0031 and ADR-0148 did.
- Each entry stays `open` in the backlog while its row is `planned`. The feature PR that ships a row deletes its entry and regenerates the backlog index, as the tenth goal did.
- The rows ship in five bundles, one branch and one PR for each bundle:
  1. 0000192 runs first. It fixes the MCP tools that later bundles use to build test boards.
  2. 0000194 and 0000197 share one renderer, so people and agents see the same picture.
  3. 0000195 and 0000196 build on that renderer for print and the wrap-up report.
  4. 0000198 saves snapshots, which can then use the exports of bundles 2 and 3.
  5. 0000152 runs last. Most of it shipped with the eighteenth goal, so the row checks each point and builds only what is missing.
- A bundle of two rows marks both rows shipped with the same PR, as the nineteenth goal did.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One PR for each row | Each row reverts alone | Seven CI runs, and the image rows would land a renderer twice | The paired rows share code |
| The smooth UI row first | The highest priority entry lands first | Most of it already shipped, and the exports would land later | Its check needs no other row, so it waits for the rows that add features |
| Snapshots before images | Snapshots land sooner | A snapshot export would need its own renderer | Snapshots reuse the export code |

## Consequences

**Positive:**
- The MCP fixes land before later bundles build test boards through the MCP server.
- One renderer serves the app, the API, print, and the report.

**Negative:**
- A fault in a bundle of two rows holds back both rows.

## Related ADRs

- ADR-0031 - related-to
- ADR-0148 - related-to
- ADR-0187 - related-to
