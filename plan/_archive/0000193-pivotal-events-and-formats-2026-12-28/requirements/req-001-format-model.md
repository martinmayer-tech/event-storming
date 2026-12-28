# REQ-001: The board model names the workshop format

## Acceptance criteria

- AC-1: board-model exports `FORMATS`, `FORMAT_LABELS`, `DEFAULT_FORMAT`, `FORMAT_KINDS`, `isFormat`, `formatOf`, and `setFormat`. The old phase names stay as aliases.
- AC-2: the stored canvas key stays `phase`, so every saved board keeps its format with no migration.
- AC-3: the canvas file writes `workshopFormat`. Import reads `workshopFormat` or the older `phase`.
