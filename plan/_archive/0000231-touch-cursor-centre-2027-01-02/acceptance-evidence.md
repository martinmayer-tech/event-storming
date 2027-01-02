# Acceptance evidence - 0000231-touch-cursor-centre

## Checks

- `prose-check.mjs check` exits 0 on every changed Markdown file.
- `docs-check.mjs check` and `docs-check.mjs ship --base origin/main` exit 0.
- `consistency-check.mjs` prints `clean`.
- `eslint` and `tsc --noEmit` pass on the changed files of every component.
- The local suites ran on the changed components only, as the build log records. CI runs the full suite and the browser matrix on the PR.

## Docs edit pass

One cycle over the interface contracts, the coverage docs, ADR-0218, ADR-0238, ADR-0239, and the overview, registry, and graph against `writing-standards.md`. The final `prose-check.mjs check` exits 0.

## Criteria

| Criterion | Outcome | Evidence |
|-----------|---------|----------|
| REQ-001 AC-1: centre on start | pass | `src/canvas-web/test/touch-cursor.test.ts:10` and `:41`. `src/e2e/tests/touch-cursor.spec.ts:66` passed in Chromium on a 390 by 844 phone |
| REQ-001 AC-2: centre after a pan | pass | `src/e2e/tests/touch-cursor.spec.ts:89`: a two-finger pan of (-60, -40) moved Bob's cursor by (+60, +40) on Alice's page |
| REQ-001 AC-3: the keyboard | pass | `src/canvas-web/test/touch-cursor.test.ts:45`, `:49`, and `:54` |
| REQ-002 AC-1: mouse | pass | `src/canvas-web/test/touch-cursor.test.ts:28`. `src/e2e/tests/live-cursors.spec.ts:48` passed in Chromium |
| REQ-002 AC-2: touch on a hybrid device | pass | `src/canvas-web/test/touch-cursor.test.ts:14` and `:33`. `src/e2e/tests/touch-cursor.spec.ts:78`: a tap moved nothing |
| REQ-003 AC-1: voice icon | pass | `src/canvas-web/test/voice-icons.test.ts:42`. `src/canvas-web/test/voice-board.test.ts:124` and `:133`. `voice-icons.spec.ts` reads the usernames in CI |
| REQ-003 AC-2: long username | pass | `src/canvas-web/test/voice-icons.test.ts:42` |
| REQ-004 AC-1: full name | pass | `src/canvas-web/test/presence-list.test.tsx:78`. `src/sync-server/test/voice-icons.test.ts:76`. `src/e2e/tests/touch-cursor.spec.ts:108` read "bob (Bob Test)" |
| REQ-004 AC-2: no full name | pass | `src/canvas-web/test/presence-list.test.tsx:78` |
| REQ-004 AC-3: unsafe name | pass | `src/sync-server/test/voice-icons.test.ts:39`. `src/board-model/test/voice-spot.test.ts` |
| NFR-001: verified names only | pass | `src/sync-server/test/voice-icons.test.ts:31` |
| NFR-002: prose | pass | `prose-check.mjs check` exits 0 |
