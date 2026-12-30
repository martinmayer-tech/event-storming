# Build report - 0000207-proximity-voice-and-chat

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 0 | 0 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 16 | 1013 | 0 |
| P3 Validate and Accept | 0 | primary | 56 | 3383 | 0 |
| P4 Ship | 0 | primary | 1 | 69 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000207-proximity-voice-and-chat

## Agent assessment

- Scope: bundle 7 of the twentieth goal. Voice and chat run in the proximity service through its MIT SDK, and the old code goes (ADR-0213).
- Records: the run kept no log. The final pass wrote this one from the commit times, so the phase times are the commit times.
- Known limits: install day stays with the human. A restart of the proximity service clears chat.
- Parallelism: none recorded.
- Self-corrections: 5. A stale test count, a wrong restart sentence, the order of agent posts, a spec gate that took the proximity socket, and image pulls that hit a registry limit.
- Local Playwright: `proximity-full-path.spec.ts`, `chat.spec.ts`, `voice.spec.ts`, and `tutorial.spec.ts` passed 9 of 9 in Chromium.
- Screenshots: `goal20-b7-chat.png` shows a person's message and an agent's message in the Chat panel.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | 638 (run 52750637445) | 420 | breach |

Breaches: 1. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

No dispatched units.
