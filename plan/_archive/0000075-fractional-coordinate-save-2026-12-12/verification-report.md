---
title: "Verification Report - 0000075-fractional-coordinate-save"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000075-fractional-coordinate-save

## Started

- A scratch Playwright spec signed Alice in through Keycloak. It used the sync server on the memory store and the Vite page.
- It added a sticky, zoomed to 272% with Ctrl and the wheel, and dragged the sticky 50 px.
- The hunt's Chromium probe rendered `StickyEditForm` alone with x set to 123.5, 120.80000000000001, and 123.
- Both checks ran on new code and on the `origin/main` copy of `StickyEditForm.tsx`.

## Run

1. Browser, new code: the drag left x at 58.39397205857212. A text change and **Save** closed the form, and the list showed the new text.
2. Browser, old code: the same drag and **Save** left the form open, and the text change went nowhere.
3. Chromium probe, new code: each of the 3 values submitted once, with no step mismatch.
4. Chromium probe, old code: 123.5 submitted nothing, with "The two nearest valid values are 123 and 124."

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser click-through and form test | verified | Steps 1 to 4. `src/canvas-web/test/edit-move-delete.test.tsx:377`. |
