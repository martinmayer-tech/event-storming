# Acceptance Evidence - 0000141-event-stream-url-token

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,322 passed, 0 new failures, 1 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. One low finding remains. An outside client must change to a header.
3. Execution: Chromium opened the stream with a subprotocol token and got the snapshot. The server refused the same token in the URL.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.
