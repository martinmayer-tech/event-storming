# Acceptance Evidence - 0000173-pivotal-events

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: board-model 311, canvas-web 647, agent-mcp 147, e2e vitest 169, and sync-server 468 with 100 skipped. Self-corrections: 3.
   - CI found the wider dock put **Tutorial** under the open side column. The column now stops above the dock at every width.
   - The first frame drag in the browser pressed a sticky beside the short title bar. The title bar now spans the frame.
   - The rail structure icons lost to a broader CSS rule and showed a dot. The icon rules now carry the higher weight.
2. Security: no finding. See `security-report.md`.
3. Execution: `board-objects.spec.ts` in Chromium with axe-core, and nine related specs, against the agent's own servers. A screenshot of the final state shows the pivotal line, the lane tab, the frame, the label, and the arrow. CI runs every spec in three browsers and the Performance gate.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
