# REQ-002: a person exports the board as a PDF poster

Tests label it 0000195 REQ-001 and REQ-002.

## Acceptance criteria

- AC-1: **Export PDF** in the board menu opens a dialog with the layout, paper, orientation, print size, area, parts, and cover.
- AC-2: the dialog shows the page count and the printed text height, and refuses a poster past the limit.
- AC-3: the PDF holds one page per tile and the cover, and embeds Inter with a ToUnicode map, so its text stays searchable.
- AC-4: the app loads the PDF writer only on export, and the dialog passes axe-core with Escape giving focus back.
