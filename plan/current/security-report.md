# Security Report - 0000172-multi-select

## Findings

None open.

## Checks

- The change adds no route, no dependency, and no new kind of write. Group actions call the same board-model writes as single ones: `updateSticky`, `addSticky`, and `deleteSticky`.
- The server checks each write as before. A viewer's page offers no selection, and the sync server drops any viewer update anyway.
- Duplicate checks the canvas cap for the whole group first, so a full canvas gets no copy and the server never ends the sync (ADR-0151).
- The selection bar and the row checkboxes render kind names from the style table and sticky text as text, never as HTML.
- The undo stack holds only this page's own steps, under one origin object. Other people's changes never enter it.
- The page loads no new script or style source, so the content security policy holds.

## Overall risk

Low. No critical, high, or medium finding.
