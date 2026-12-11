---
title: "Discovery - 0000028-tutorial-collaboration"
summary: "Raw findings before the self-check for the collaboration tutorial."
---
# Discovery - 0000028-tutorial-collaboration

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000027 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `aa848d0` after PR #27 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.18.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The roadmap row asks the tutorial to teach sharing a canvas, the presence list, and the edit history by doing each step.
- `src/canvas-web/src/tutorial.ts` holds 16 steps. Each check reads canvas snapshots only, so no check can see a share, a person, or an open panel.
- `SharePanel.tsx` shows the invite form to the owner only. A successful invite calls `putInvite` and refreshes the list.
- `PresenceList.tsx` lists the actors of the last presence push. The sync server keeps one entry per subject, so a second tab of one person adds no entry.
- `HistoryPanel.tsx` loads the newest 50 entries when it opens.
- Progress stores the step id and a start snapshot (ADR-0039). New steps before `finish` move no saved step.
- Row 0000029 adds chat and voice steps, which also need signals from outside the canvas.
- Constraining ADRs: ADR-0023, ADR-0037, ADR-0038, and ADR-0039.
- Backlog: empty.
- Repo instructions: none.
