---
title: "ADR 0248: Mind maps as topic items laid out in the writer's transaction"
summary: "A topic item holds text, a parent, and a side. board-model lays the whole map out in the transaction that changes it, so the places live in the document and every reader agrees."
status: "proposed"
component: "board-model"
version: "0.1.0"
---
# ADR-0248 - Mind maps as topic items laid out in the writer's transaction

**Feature:** 0000242-mind-map
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T09:43:41Z

## Context

Row 0000242 asks that a person grows a mind map from a central topic with a key press per branch. The board lays the branches out as they grow. Items of ADR-0240 hold one field table per type. Connectors of ADR-0243 join any two items.

## Options for the tree

1. **Shapes joined by connectors.** The tree would live in the connector root. A layout would need to read every connector, and the branch lines would crowd the connector tools.
2. **A topic item type with a parent field.** The tree lives on the items. The page draws a curved branch from each topic to its parent.

## Options for the places

1. **Each page lays the map out when it draws.** The stored places would differ from the drawn ones, so the board image, search, and agents would disagree with the page.
2. **The writer lays the map out in its own transaction.** The places live in the document, and every reader agrees.

## Decision

The agent chose a topic item type and the writer's layout.

- A `topic` holds `text`. Every topic but the root holds `parent`, the id of another topic. A first-level topic holds `side`, left or right.
- `addItem`, `updateItem`, and `deleteItems` lay the map out in the same transaction when a topic changes. Deleting a topic deletes its branch.
- The layout is a tidy tree. Children stack top to bottom in creation order, each branch takes the height of its subtree, and a parent centres on its children. Columns sit 64 pixels apart and siblings 16 pixels apart.
- A topic takes its size from its text: a root 18 pixels bold and other topics 16 pixels, from 80 to 320 pixels wide.
- A new first-level topic goes to the side with fewer topics, right first.
- The root keeps its place. A patch of the root's place moves the whole map. A patch of another topic's place lasts until the next layout.
- A parent that names no topic, or a loop, makes that topic a root of its own, so a broken tree still draws.

## Consequences

- The board image, search, the minimap, and agents read the places as drawn.
- Two people who add topics at once can overlap until the next change lays the map out again.
- A person can't move one branch by hand. A later row may add reparenting.
