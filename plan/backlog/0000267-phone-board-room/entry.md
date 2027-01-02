---
title: "Backlog Entry: 0000267 - The rail and item toolbar cover much of a phone board"
summary: "On a 390 by 844 phone, the tool rail, the panel dock, the header, and the item toolbar leave little board to draw on."
status: "open"
priority: "medium"
theme: "phone"
---
# Backlog Entry: 0000267 - The rail and item toolbar cover much of a phone board

**Source feature:** 0000233-board-items-model

**Source phase:** P3

**Deferral source:** discovered mid-flight

**Date filed:** 2027-01-02

---

## Problem

On a 390 by 844 phone viewport, the board header takes about 180 pixels at the top. The tool rail and the panel dock take the lower half. With a draw tool on or an item selected, the item toolbar takes about 200 pixels below the header. The browser spec `src/e2e/tests/items.spec.ts` has to tap beside the toolbar to reach the board.

## Suggested Action

Collapse the rail to one row of tool buttons on a phone. Fold the item toolbar into a compact bar whose colour button opens the palette.

## Why Deferred

Bundle 10 of ADR-0237 (0000265) sweeps the phone layout. A layout change here would touch the rail, the dock, and the header, beyond the item tools.
