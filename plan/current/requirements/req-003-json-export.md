---
title: "Requirement: REQ-003 - JSON export"
summary: "The button and the board-model function that download a canvas as a JSON file."
status: "active"
version: "0.4.0"
---
# Requirement: REQ-003 - JSON export

**Skill:** [plan](../skills/ravintio-plan/SKILL.md)
**Feature:** 0000004-persistence-export
**Source:** US-003
**Priority:** must-have

## User Story

As a facilitator, I download a canvas as a JSON file, so that I keep a copy or move it elsewhere.

## Functional Requirements
- `board-model` owns the canvas JSON format, version 1. The `CanvasJson` type has the fields `format`, `version`, `canvasId`, `exportedAt`, and `stickies`.
- `format` holds the string `"eventstorming-canvas"` and `version` holds the number `1`.
- `canvasId` holds the canvas identifier as a string. `exportedAt` holds an ISO-8601 timestamp.
- Each entry in `stickies` holds the six fields `id`, `kind`, `text`, `x`, `y`, and `createdAt`.
- `exportCanvas(doc, canvasId, now = new Date())` returns a `CanvasJson`. It lists the stickies in `listStickies` order.
- `serialiseCanvas` turns a `CanvasJson` into pretty JSON with a 2-space indent.
- `exportCanvas` reads the document and never writes to it.
- `canvas-web` shows an **Export JSON** button. A press builds a Blob of type `application/json` and downloads it as `{canvasId}.json`.
- The **Export JSON** button works from the keyboard with Enter and Space.

## Acceptance Criteria
- [ ] AC-1: Export holds every sticky in order
  - Given a canvas with three stickies of different kinds
  - When the facilitator exports the canvas
  - Then the file lists all three stickies in `listStickies` order
  - And each sticky holds `id`, `kind`, `text`, `x`, `y`, and `createdAt`
- [ ] AC-2: The button downloads a named file
  - Given a canvas with the identifier "workshop-1"
  - When the facilitator presses **Export JSON**
  - Then the browser downloads a file named "workshop-1.json" of type `application/json`
  - And the file holds `format` "eventstorming-canvas" and `version` 1
- [ ] AC-3: An empty canvas exports an empty list
  - Given a canvas with no stickies
  - When the facilitator exports the canvas
  - Then the file holds `"stickies": []`

## Dependencies
- REQ-004 reads the format that this requirement defines.
- ADR-0003 sets the sticky schema that the format mirrors.
