# Build report - 0000085-view-centre-chat-limit

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 3.
  - The first test assumed both pan limits pass the chat limit. Only one side does. Avoidable: compute both sides before writing the test.
  - The docs pass removed an ADR cite that sat on the wrong row. Avoidable: cite on a row that names the changed state.
  - The ship check then flagged the registry, so the agent cited ADR-0101 on the view state. Avoidable: rerun the ship check after each docs pass.
- **Improvement suggestions:**
  - P3: rerun `docs-check.mjs ship` right after the docs pass commit.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1): the agent fixed the test premise.
  - Rework: REQ-001 (U2): the agent moved the registry cite to the view state.
- **Inherited failures:** none.
