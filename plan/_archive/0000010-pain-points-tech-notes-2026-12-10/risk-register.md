---
title: "Risk Register - Pain points and technology notes"
summary: "Technical, operational, security, and compliance risks of canvas phases, the pain points panel, and technology notes with their mitigations."
status: "active"
version: "0.10.0"
---
# Risk Register - Pain points and technology notes

**Feature:** 0000010-pain-points-tech-notes
**Version:** 0.10.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A 0.9.0 browser in an open tab meets a document with a `canvas` root | medium | low | Old clients ignore unknown roots, and the 0.10.0 server accepts them. The project runs only locally, so no old server stays in use. | open |
| R-002 | technical | A large note slows sticky rendering on a canvas with many stickies | low | low | The canvas draws a "T" tag, never the note text. The note limit matches the 500-character text limit. | open |
| R-003 | security | Notes carry prompt text that steers an MCP agent | medium | low | MCP sticky results keep the UNTRUSTED note, which now names notes. The OpenAPI text marks `note` as untrusted data. | open |
| R-004 | security | The server shadow treats an update that creates the `canvas` root as a generic type and skips its check | medium | high | `updateCheck.ts` defines the `canvas` map in the shadow before it applies an update. `update-check.test.ts` forges an extra key, a bad phase, and a non-map `canvas` root, and expects each refusal. | open |
| R-005 | security | A browser renders a note as HTML and runs injected script | low | high | canvas-web renders notes through React text nodes only. A test stores `<img src=x onerror=alert(1)>` as a note and finds no `img` element. | open |
| R-006 | technical | The phase palette hides `command` and `policy` at the Big Picture default, and existing palette and e2e tests pick them | high | low | U3 sets the phase in `palette-legend.test.tsx` and `edit-move-delete.test.tsx`. U5 sets the phase to Software Design in `pan-zoom.spec.ts` and `shared-changes.spec.ts`. | open |
| R-007 | technical | The edit form offers only the phase kinds and silently changes the kind of a sticky from another phase | medium | medium | The edit form adds the current kind of the sticky to its options. A test edits a `policy` sticky at Big Picture and keeps its kind. | open |
| R-008 | technical | Canvas file version 2 breaks tests and agents that expect version 1 | high | low | The parser accepts versions 1 and 2. U1, U2, U4, and U5 update each version assertion named in the Test impact table. | open |
| R-009 | operational | A version 2 file from 0.10.0 fails to import into a 0.9.0 build | low | low | The changelog names the version bump. Version 1 files still import into 0.10.0. | open |
| R-010 | security | A viewer changes the phase or a note through Yjs or REST | low | medium | `PUT /phase` needs the editor role. The Yjs read-only rule refuses every viewer update. Tests cover 403 `read-only` and a viewer Yjs write. | open |
| R-011 | technical | A phase change takes longer than 200 ms to reach another browser | low | medium | The phase travels over the existing Yjs link. An integration test measures p95 over 50 changes on a local run. | open |
| R-012 | compliance | A note holds personal data that the canvas file export then carries | low | low | Notes carry the same data class as sticky text, which is internal. The design adds no new personal data field. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Three phases match eventstorming.com guidance for this tool. Likelihood medium. | A later row adds phases to `PHASES` | open |
| A-002 | One note per sticky meets the need. Likelihood medium. | A later row turns `note` into a list | open |
