# Build report - 0000063-text-length-code-points

## Agent assessment

- **Parallelism:** U1 and U2 shared a batch but ran one after the other inline. The docs pass subagent ran in the background while the agent wrote the P3 reports.
- **Self-corrections:** 3.
  - The first agent name RED came from a helper scoped to another test block. Avoidable: read the helper's scope before reuse.
  - The old-code probe stopped on a missing alert. Avoidable: give each probe a path for the old behaviour.
  - Discovery claimed zod counts UTF-16 units. Avoidable: probe the library in P0, as the 0000062 run did with Yjs.
- **Improvement suggestions:**
  - P0: confirm each claim from a bug hunt with a scratch probe before the design.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-002 (U2), a test helper out of scope.
- **Inherited failures:** none.
