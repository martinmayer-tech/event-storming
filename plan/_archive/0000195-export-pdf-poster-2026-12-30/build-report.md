# Build report - 0000195-export-pdf-poster

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 21 | 1291 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 16 | 992 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 1 | 0 |
| P4 Ship | 0 | primary | 15 | 949 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000195-export-pdf-poster

## Agent assessment

- Scope: bundle 3 of the twentieth goal. People print a board as a PDF poster, one sheet or tiles with a cover, and export a wrap-up report as Markdown or CSV. Agents read the same report through the REST API and the MCP server (ADR-0208).
- Scope changes: row 0000196 shipped in this run with 0000195, since both extend the export menu and share the renderer.
- Known limits: the poster has no sticky shadows, since svg2pdf.js draws no blur. The report pairs a hotspot with the nearest event in its lane when no connector or link names one, so a stray hotspot can pair with the wrong event.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 6. The cover drew blank for a repeated fill attribute. Crop marks ran into the footer. The CSV guard caught negative numbers. A count read "2 domain event". Two log lines ran long, and the first GREEN marks fell in the RED second.
- Local Playwright: `agents.spec.ts` calls port 1234, so it fails on the temporary ports. `account.spec.ts` and `team.spec.ts` failed locally on an unusable account service answer. CI passed every suite on three browsers.
- Screenshots: Playwright from the e2e package ran a local build on ports 1240 and 5180, and Chromium's own viewer drew the PDF pages.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 5 | 0 |
| docs | inline | 1 | 0 |
