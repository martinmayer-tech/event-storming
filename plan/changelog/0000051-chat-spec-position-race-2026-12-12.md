# Changelog (0000051-chat-spec-position-race, 12 DEC 2026)

**Feature:** Chat spec position race
**Version:** 0.24.6 (e2e 0.24.1, unchanged)
**PR:** [#53](https://github.com/martinmayer-tech/event-storming/pull/53). The north-star skill sets the link in its post-merge commit.

## What changed

- The chat and voice specs wait for **Reset view** to turn on before the far browser pans.
- The chat spec checks that the far message lies 1,200 units right of the first.
- ADR-0067 records the decision.

## Why

The Canvas view drops pan keys until the PixiJS scene starts. The specs pressed the keys once **Add sticky** showed, which can come first. Carol then stayed near Alice, and the chat spec failed at random.

## Deviations

- The roadmap row blamed the server. The chat filter runs in the browser, so the fix waits for the scene instead.

## Validation results

- The clean clone passed 1066 tests and skipped 1.
- Playwright passed 40. The chat and voice specs passed 10 of 10 runs.
- A probe that holds the renderer for 4 s failed without the wait and passed with it.

## Skipped phases

None.
