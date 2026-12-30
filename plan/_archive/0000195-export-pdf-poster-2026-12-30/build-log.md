---
title: "Build Log - 0000195-export-pdf-poster"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000195-export-pdf-poster

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000195-export-pdf-poster` |
| Pipeline start | `2026-12-30T07:31:28Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T07:31:28Z` |
| End | `2026-12-30T07:52:59Z` |
| Wall clock | `21` |
| Wall clock (s) | `1291` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: bundle 3 of the twentieth goal ships rows 0000195 and 0000196 in one run. People print a board as a PDF poster and export a wrap-up report, and agents read the same report. (2026-12-30T07:52:59Z)
- Check: the app exports JSON and images only. No PDF, no report, and no report route or MCP tool exist. The bundle 2 renderer writes SVG with no DOM. (2026-12-30T07:52:59Z)
- Choice: the poster measures text with the Inter font file, as the server image does, so fitted text matches the embedded font. The font reader moves from sync-server into board-model. (2026-12-30T07:52:59Z)
- Choice: board-model builds the report from the board document. The app, the new GET report route, and the get_board_report MCP tool share it. CSV cells that read as formulas get an apostrophe. (2026-12-30T07:52:59Z)
- Complete: P0 (2026-12-30T07:52:59Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T07:52:59Z` |
| End | `2026-12-30T07:52:59Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Six requirements live in plan/current/requirements. The lead builds every unit inline and test first. (2026-12-30T07:52:59Z)
- U1 is the poster planner and page writer, U2 the app PDF export, and U3 the report builder. (2026-12-30T07:52:59Z)
- U4 is the app report export, U5 the report route and MCP tool, and U6 the ADR and records. (2026-12-30T07:52:59Z)
- Complete: P1 (2026-12-30T07:52:59Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T07:52:59Z` |
| End | `2026-12-30T08:09:31Z` |
| Wall clock | `16` |
| Wall clock (s) | `992` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Choice: board-model plans the poster and writes each page as an SVG in millimetres from the shared renderer. The app turns the pages into one PDF. (2026-12-30T07:53:06Z)
- Choice: jsPDF and svg2pdf.js run in the browser with Inter embedded, so the PDF text stays real, searchable text. (2026-12-30T07:53:06Z)
- Choice: one sheet takes A0 to A3. Tiles take A4 or Letter at 50, 75, or 100 percent, with a 10 mm overlap, crop marks, cut lines, and page numbers. (2026-12-30T07:53:06Z)
- Choice: a cover holds the name, format, date, legend, and a page map. (2026-12-30T07:53:06Z)
- Choice: dependencies jspdf 4.2.1 and svg2pdf.js 2.10.0, both MIT. Their own packages are MIT, or MPL-2.0 OR Apache-2.0 for dompurify. (2026-12-30T07:53:06Z)
- Check: pnpm audit shows 1 low and 1 moderate advisory, both on main. (2026-12-30T07:53:07Z)
- RED: U1 (code, 2026-12-30T07:53:31Z)
- U1 RED: poster.test.ts could not load. board-model had no poster planner, no page writer, and no within option. (2026-12-30T07:53:31Z)
- U1 GREEN: poster.test.ts passes 10 of 10. A cover first failed to parse for a repeated fill attribute, so a test now checks every page tag. (2026-12-30T07:53:31Z)
- RED: U3 (code, 2026-12-30T07:53:31Z)
- U3 RED: report.test.ts could not load. board-model had no report builder, Markdown writer, or CSV writer. (2026-12-30T07:53:31Z)
- U3 GREEN: report.test.ts passes 10 of 10, and board-model passes 556. (2026-12-30T07:53:31Z)
- RED: U2 (code, 2026-12-30T07:53:31Z)
- U2 RED: the PDF part of export-poster-report.test.tsx could not load. The app had no PDF writer or Export PDF dialog. (2026-12-30T07:53:31Z)
- RED: U4 (code, 2026-12-30T07:53:32Z)
- U4 RED: the report part of export-poster-report.test.tsx could not load. The app had no Export report dialog. (2026-12-30T07:53:32Z)
- U4 GREEN: export-poster-report.test.tsx passes 8 of 8. The Markdown holds the board picture, and the CSV starts with a byte order mark. (2026-12-30T07:53:32Z)
- RED: U5 (code, 2026-12-30T07:53:32Z)
- U5 RED: board-report-api.test.ts and board-report-tool.test.ts could not load. No report route or MCP tool existed. (2026-12-30T07:53:32Z)
- U5 GREEN: board-report-api.test.ts passes 5 of 5, and board-report-tool.test.ts passes 2 of 2. agent-mcp passes 315. (2026-12-30T07:53:32Z)
- GREEN: U1 (code, 2026-12-30T07:53:40Z)
- Done: U1 (code, inline, none, 2026-12-30T07:53:40Z)
- GREEN: U3 (code, 2026-12-30T07:53:40Z)
- Done: U3 (code, inline, none, 2026-12-30T07:53:40Z)
- GREEN: U2 (code, 2026-12-30T07:53:42Z)
- Done: U2 (code, inline, none, 2026-12-30T07:53:42Z)
- GREEN: U4 (code, 2026-12-30T07:53:42Z)
- Done: U4 (code, inline, none, 2026-12-30T07:53:42Z)
- GREEN: U5 (code, 2026-12-30T07:53:42Z)
- Done: U5 (code, inline, none, 2026-12-30T07:53:42Z)
- U2 GREEN: the dialog shows the page count and refuses past 100 pages. The PDF holds Inter, a ToUnicode map, and one page per tile. (2026-12-30T07:53:42Z)
- The e2e spec export-poster-report.spec.ts passes 2 of 2 in Chromium. Screenshots show the menu, the PDF dialog, the cover, a tile, one A2 sheet, and the report. (2026-12-30T08:09:31Z)
- Check: a11y, access, board chrome, edit, keyboard, and JSON specs pass. agents.spec.ts calls port 1234, so it fails on the temporary ports. (2026-12-30T08:09:31Z)
- Check: account.spec.ts and team.spec.ts fail locally, as the account service answer was unusable. The change does not touch either page. (2026-12-30T08:09:31Z)
- Complete: P2 (2026-12-30T08:09:31Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T08:09:31Z` |
| End | `2026-12-30T08:09:32Z` |
| Wall clock | `0` |
| Wall clock (s) | `1` |
| Model tier | primary |
| Skills loaded | ravintio-verify |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U6 (docs, 2026-12-30T08:09:31Z)
- U6 RED: coverage-counts.test.ts listed 5 test files with no coverage row, and docs-check found 5 breaches. (2026-12-30T08:09:31Z)
- GREEN: U6 (docs, 2026-12-30T08:09:32Z)
- Done: U6 (docs, inline, none, 2026-12-30T08:09:32Z)
- U6 GREEN: coverage-counts.test.ts passes, docs-check and prose-check exit 0, and ADR-0208 records the dependencies. (2026-12-30T08:09:32Z)
- Self-review: the report route only reads, the CSV defuses formulas, the Markdown escapes sticky text, and the MCP tool marks the report untrusted. (2026-12-30T08:09:32Z)
- Complete: P3 (2026-12-30T08:09:32Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T08:09:32Z` |
| End | `2026-12-30T08:18:37Z` |
| Wall clock | `9` |
| Wall clock (s) | `545` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Human waiver: Batched markers, 2026-12-27, the standing human waiver covers this run. The lead marked the inline units after their checks ran. (2026-12-30T08:10:24Z)
- Self-correction: the cover page drew blank, since a page-map label held two fill attributes. The text helper now skips its own fill, and a test checks every tag. (2026-12-30T08:10:36Z)
- Self-correction: crop marks ran into the tile footer. The footer now sits 6 mm in from the margin. (2026-12-30T08:10:36Z)
- Self-correction: the CSV guard gave negative numbers an apostrophe. Plain numbers now skip the guard. (2026-12-30T08:10:36Z)
- Self-correction: the report counts read 2 domain event. The count line now uses plurals. (2026-12-30T08:10:36Z)
- Self-correction: two build log lines ran past 25 words, and the script refused them. Shorter lines replaced them. (2026-12-30T08:10:36Z)
- Self-correction: the first GREEN marks fell in the RED second, and the script refused them. Each unit's check ran again before its GREEN mark. (2026-12-30T08:10:36Z)
- P4: every PR check passed on the first run, with no stalled browser install. (2026-12-30T08:25:07Z)
- Complete: P4 (2026-12-30T08:25:21Z)

- P4 closed: 2026-12-30T08:18:37Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `47` |
| Total wall clock (s) | `2829` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `6` |
| Phases skipped | `none` |
- CI duration: 25s (run 52709362589, 2026-12-30T08:25:35Z)
- Merged: PR #240 (2026-12-30T08:18:37Z)
