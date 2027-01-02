---
title: "ADR 0243: Connector styles, arrowheads, and labels between any two items"
summary: "Connectors gain optional style, arrow, and label fields, and an end may be a sticky or an item. An old connector reads as a straight arrow, so no stored data changes."
status: "proposed"
component: "board-model"
version: "0.1.0"
---
# ADR-0243 - Connector styles, arrowheads, and labels between any two items

**Feature:** 0000237-connector-styles
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T08:26:05Z

## Context

Row 0000237 asks for straight, elbow, and curved connectors with a chosen arrowhead and a label. ADR-0190 built connectors between two stickies, with `from`, `to`, and `createdAt`. ADR-0240 put items in the same UUID space as stickies, so a connector end can name either. EventStorming connectors must keep working.

## Options for the store

1. **Connectors as a new item type.** A connector would take `x`, `y`, and a size it doesn't have. Every reader of the old root would need a second path.
2. **Optional fields on the `connectors` root.** An old entry stays valid. The update check gains three optional rules.

## Options for the arrowhead

1. **One field with four values:** `end`, `start`, `both`, or `none`.
2. **Two head fields, one per end, each with a head shape.** It offers more than Miro's common use and doubles the toolbar.

## Decision

The agent chose option 2 for the store and option 1 for the arrowhead.

- A connector may hold `style`: `straight`, `elbow`, or `curved`. An absent style reads as `straight`.
- A connector may hold `arrow`: `end`, `start`, `both`, or `none`. An absent arrow reads as `end`.
- A connector may hold `label`: 1 to 120 code points, trimmed, with no control character. An empty label removes the field.
- `from` and `to` each name a sticky or an item of the canvas. `addConnector` checks both. One pair still holds at most one connector.
- `updateConnector` changes the style, the arrow, or the label. Only board-model functions write the root.
- The page's Connector tool starts on `elbow`, as FigJam's does. The Connect button of the selection bar keeps a straight connector for EventStorming flow.
- `deleteItems` deletes the connectors of each deleted item in the same transaction, so one undo brings both back.
- `listConnectors` lists each connector whose two ends the canvas holds, as a sticky or an item.
- Readers that work on EventStorming flow, such as the report, arrange, and the format guide, skip a connector with an item end.

## Consequences

- A team joins shapes, text, plain stickies, and stickies in one diagram.
- Old connectors and old clients keep working. An old client draws a styled connector as a straight arrow.
- A server older than 0.67.0 refuses a connector with the new fields, so the live server updates first.
- A connector takes no colour or dash pattern.
