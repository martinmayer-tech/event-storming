# Acceptance Evidence - 0000126-firefox-canvas-tab-trap

## Checks

- Full suite with the test database: 1242 passed, 0 failed. Self-corrections: 1.
- Playwright in three engines: 116 passed, 4 skipped, 0 failed, with no expected failure.
- docs-check ship: ok. prose-check: ok.

## Security

- No critical or high finding.

## Execution

- REQ-001 AC-1 verified in Chromium, Firefox, and WebKit.
- A Firefox probe found no keyboard trap. ADR-0138 corrects the finding in ADR-0137.
- Not verifiable: none.

## Search evidence

- No program reported missing.

## Docs edit pass

- `src/e2e/docs/quirks.md` and 3 living docs: 1 cycle, 0 edits, prose-check exit 0.
