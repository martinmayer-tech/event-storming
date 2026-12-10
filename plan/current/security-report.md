---
title: "Security Report - 0000011-accessibility"
summary: "Security review of the Canvas view keys, the keyboard Move mode and its live region, panel focus and Escape, the kind outlines and the Pixi render group, and the axe-core and keyboard specs."
---
# Security Report - 0000011-accessibility

**Skill:** [validate-and-accept](../../.claude/skills/ravintio-validate-and-accept/SKILL.md)
**Feature:** 0000011-accessibility
**Version:** 0.11.0

> It is advisory. The review makes no code changes. All findings require human review before action.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** canvas-web, e2e
**Review Scope:** code review and dependency audit over `git diff origin/main...HEAD -- src pnpm-lock.yaml` (33 files)

No critical, high, or medium finding exists. One low finding stays accepted.

- A held arrow key in Move mode sends one write per key repeat (S-001). The server sets no rate limit on Yjs updates.
- The new text reaches the DOM as React text and attributes only (S-002).
- A viewer gets no **Move** button, and the server still drops every viewer update (S-003).
- The live region never reads a note (S-004).
- No new key handler traps focus or takes keys from a field (S-005).
- `@axe-core/playwright` and `axe-core` stay out of every app bundle and image (S-007).

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | config | canvas-web, sync-server | Move mode writes on each `keydown`, key repeats included (`src/canvas-web/src/CanvasPage.tsx:195-217`). A drag writes once at its end (`src/canvas-web/src/dragHandler.ts:24`). A held key at a common 30 Hz repeat thus sends 30 updates a second. A scratch Yjs run of 600 nudges measured 30.4 bytes per update, about 0.9 KB a second. The document grew by 30 bytes in all, as Yjs collects the old values. Each update also costs one history `mergeLatest` query (`src/sync-server/src/history.ts:307-313`) and one stream event per agent. No server rate limit exists (0000007 S-004). A scripted editor could already send more. | Coalesce nudges to one write per animation frame in a later row, if load data shows a need. | accepted |
| S-002 | informational | injection | canvas-web | The **Move** name and the live region carry sticky text only through React. The name is a JSX attribute (`CanvasPage.tsx:325`). The message is a JSX text child (`CanvasPage.tsx:102-105,374-376`). The kind name comes from the fixed style table through `styleForKind`, so a forged kind reads as "Domain event". The SVG swatch reads width, height, fill, and points from `STICKY_STYLES` only (`src/canvas-web/src/KindLegend.tsx:32-55`). No user value reaches an SVG attribute. No `innerHTML` or `dangerouslySetInnerHTML` exists in canvas-web. | none | mitigated |
| S-003 | informational | auth | canvas-web, sync-server | The **Move** button sits inside the `!readOnly` block (`CanvasPage.tsx:321`). `readOnly` holds until the server grants a write role (`CanvasPage.tsx:222`). The view keys change the local view only and write nothing (`src/canvas-web/src/StickyScene.tsx:642-646`). A nudge calls the same `updateSticky` as a drag end (`CanvasPage.tsx:191,215`). The server marks a viewer link read-only (`src/sync-server/src/index.ts:412,445`). Tests passed in this review: `keyboard-move.test.tsx:149` and `sync-server.test.ts:265`. `keyboard.spec.ts:231,258` checks the viewer page as well. | none | mitigated |
| S-004 | informational | data-exposure | canvas-web | `positionMessage` builds the text from kind name, text, x, and y only (`CanvasPage.tsx:102-105`). It never reads `sticky.note`. The live region speaks only after the user's own nudge. `keyboard-move.test.tsx:63` sets a note and checks the region. `keyboard.spec.ts:249-251` checks the exact text after a note was saved. | none | mitigated |
| S-005 | informational | config | canvas-web | No key trap exists (WCAG 2.1.2). The view region handles arrows, "+", "=", "-", and "0" only, and lets modified keys pass (`StickyScene.tsx:131-155`). It wraps the canvas alone, so no field sits inside it. Move mode lets Tab pass, and a blur ends the mode (`CanvasPage.tsx:331-333`). The panel and form handlers act on Escape only (`src/canvas-web/src/usePanelFocus.ts:27-36`, `src/canvas-web/src/StickyEditForm.tsx:66-73`). Each stops the event, so one Escape closes one layer. The keyboard spec walks the whole page by Tab and Shift+Tab. | none | mitigated |
| S-006 | informational | data-exposure | canvas-web | The render group changes neither culling nor hit-testing rules (`StickyScene.tsx:592`). Culling sets `visible` from the view state, not from a world transform (`StickyScene.tsx:387`). Every member reads every sticky, so the scene hides no sticky for access reasons. The outline now sets the hit shape of each node (`StickyScene.tsx:281,304`). A click on a cut corner thus falls on the canvas behind it. | none | mitigated |
| S-007 | informational | dependency | e2e | `@axe-core/playwright` 4.14.1 sits in `devDependencies` of `src/e2e/package.json` only. Both images install with `--filter` for their own package (`src/canvas-web/Dockerfile:8`, `src/sync-server/Dockerfile:8`). No app source imports axe. A search of the current `src/canvas-web/dist/assets` found no axe code. `pnpm audit` in `src/e2e` found no known vulnerability. Both packages carry MPL-2.0, and the repo changes none of their files. | none | mitigated |
| S-008 | informational | credentials | e2e | Both specs sign in through the existing `signIn` helper with test-realm user names (`src/e2e/tests/a11y.spec.ts:60`, `src/e2e/tests/keyboard.spec.ts:139`). Neither spec holds a password, token, or secret. Neither prints to the console. The viewer mirror reads Yjs frames and logs nothing (`keyboard.spec.ts:87-103`). | none | mitigated |

## Dependency Audit

`pnpm audit` in `src/e2e` reported "No known vulnerabilities found".

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| `@axe-core/playwright` | 4.14.1 | none | none | none. Test only, MPL-2.0 |
| `axe-core` | 4.14.1 | none | none | none. Test only, MPL-2.0 |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Script in sticky text | Text in the Move name or live region | canvas-web | low | high | React text and attributes | none (S-002) |
| Viewer moves a sticky | Keys or a forged Yjs update | canvas-web, sync-server | low | medium | No Move button, read-only link | none (S-003) |
| Write flood by held key | Key repeat in Move mode | sync-server | medium | low | Small updates, history merge, Yjs collection | No rate limit (S-001) |
| Note read aloud | Live region text | canvas-web | low | low | Message omits the note | none (S-004) |
| Keyboard trap | Key handler eats Tab or field keys | canvas-web | low | medium | Scoped handlers, Escape only in panels | none (S-005) |
| Test library in production | Bundle or image pulls axe | canvas-web | low | low | devDependency, filtered installs | none (S-007) |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 Outline frame time | Not a security risk. The CI performance gate covers it. |
| R-002 Held key floods the link | Mitigated as accepted (S-001). Each update stays near 30 bytes, and the document does not grow. |
| R-003 MPL-2.0 licence | Mitigated (S-007). |
| R-004 Viewer moves a sticky by keyboard | Mitigated (S-003). |
| R-005 Live region reads a note | Mitigated (S-004). |
| R-006 Arrow keys scroll the page | Not a security risk. The region calls `preventDefault` on each handled key (`StickyScene.tsx:642-646`). |
| R-007 Tab order breaks the spec | Not a security risk. The spec finds each control by name. |
| R-008 Two Escape handlers fire | Not a security risk. Each handler stops the event (S-005). |
| R-009 e2e run time and flakes | Not a security risk. |
| R-010 Legend tests read a `span` | Not a security risk. |

## Recommendations

Ordered by priority:

1. Coalesce Move-mode writes to one per animation frame, if load data shows a need (S-001).

No critical or high finding is open.
