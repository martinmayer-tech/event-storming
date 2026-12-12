---
title: "Requirement: REQ-001 - Canvas file round trip"
summary: "Export downloads in every browser, and import accepts every file that export writes within the import limits."
status: "active"
version: "0.24.5"
---
# Requirement: REQ-001 - Canvas file round trip

**Feature:** 0000047-canvas-file-round-trip
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I export a canvas in any browser and import that file again, so a canvas file always round trips.

## Functional Requirements
- Component: canvas-web.
- Export adds its download link to the document, clicks it, and removes it. It revokes the object URL 40 s later (ADR-0063).
- Import refuses a file before the read only when its size exceeds 3 × `MAX_CANVAS_FILE_CHARS` bytes.
- `parseCanvasJson` keeps its check of 5 MiB characters after the read.

## Acceptance Criteria
- [ ] AC-1: Export keeps the URL alive for the download
  - Given a canvas with stickies
  - When the facilitator presses **Export JSON**
  - Then the page clicks a link inside the document
  - And the object URL stays valid until 40 s after the click
- [ ] AC-2: Import accepts a non-Latin file that export wrote
  - Given an exported file over 5 MiB in bytes and under 5 MiB in characters
  - When the facilitator imports it
  - Then the page reads the file and adds its stickies
  - But a file over 15 MiB fails with "the file is too large" before any read

## Dependencies
- None

## Input Validation

- [ ] Input source: the chosen file
- [ ] Allowed character pattern: unchanged, `parseCanvasJson` checks each field
- [ ] maximum length: 15 MiB in bytes before the read, 5 MiB in characters after it
- [ ] Failure behaviour: the import alert names the reason, and the canvas stays unchanged
- [ ] Logging policy: the page logs nothing
