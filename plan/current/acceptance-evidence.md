# Acceptance Evidence - 0000195-export-pdf-poster

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 556, agent-mcp 315, canvas-web 903, e2e vitest 173, and sync-server 603 with 115 skipped. Self-corrections: 6.
2. Security: no open finding. See `security-report.md`.
3. Execution: in the app, **Export PDF** prints 7 A4 pages with a cover for a two-lane board. The cover shows the legend and the page map, and each tile shows its marks and footer. One A2 sheet fits the whole board. **Export report** saves the Markdown with the board picture, and the CSV of every sticky.
4. Search evidence: `export-poster-report.spec.ts` prints a PDF and exports both report files with axe-core on both dialogs. `export-image.spec.ts` and the access, axe-core, board chrome, edit, keyboard, and JSON specs still pass in Chromium.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: row 0000196 ships in this run with 0000195, since both extend the export menu and share the renderer and the font reader.
