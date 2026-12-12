# Build report - 0000051-chat-spec-position-race

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background while the agent wrote the P3 reports.
- **Self-corrections:** 2.
  - The first Playwright call ran from `src/e2e`, where no `test:e2e` script exists. Avoidable: run it from the repo root.
  - The security report cited the wrong spec lines. Avoidable: cite lines from a grep, not from memory.
- **Improvement suggestions:**
  - P0: check where a filter runs before a roadmap row names the cause.
  - P2: a CPU throttle slows the scene and the keys alike. A held network chunk reproduces a start race.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.
