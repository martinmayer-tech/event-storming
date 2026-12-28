# Acceptance Evidence - 0000171-book-notation

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: board-model 292, canvas-web 611, agent-mcp 145, e2e vitest 169, and sync-server 462. Self-corrections: 3.
   - The first opportunity green sat too close to the hotspot in lightness. A lighter green fixed it.
   - The edit form's kind options took the sticky row border. A narrower rule fixed it.
   - The hidden rail guides sat in list items, which a spec found by their text. They now sit outside the list.
2. Security: no finding. See `security-report.md`.
3. Execution: `book-notation.spec.ts` and every changed spec in Chromium with axe-core, plus screenshots of the picker, the edit form, the tooltip, and Pain points. CI runs every spec in three browsers and the Performance gate.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
