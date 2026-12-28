# Acceptance Evidence - 0000172-multi-select

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: board-model 292, canvas-web 626, agent-mcp 145, e2e vitest 169, and sync-server 462. Self-corrections: 1.
   - The row checkbox pushed each row's Delete button onto a second line. The label now takes the spare room.
2. Security: no finding. See `security-report.md`.
3. Execution: `multi-select.spec.ts` and `pan-zoom.spec.ts` in Chromium with axe-core, plus screenshots of the marquee, the bar with its kind list, and the panel with checkboxes. CI runs every spec in three browsers and the Performance gate.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
