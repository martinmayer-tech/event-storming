# REQ-004: a person exports the report from the app

Tests label it 0000196 REQ-001.

## Acceptance criteria

- AC-1: **Export report** in the board menu saves the Markdown report or the CSV of every sticky.
- AC-2: the Markdown report holds a PNG of the board unless the person unticks it.
- AC-3: the CSV starts with a byte order mark, so spreadsheets read its text as UTF-8.
