# Build report - 0000081-sticky-text-length-unit

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - A living-docs cite pushed a dependency-graph sentence to 26 words, and the commit hook refused it. Avoidable: count the sentence before adding a cite.
  - The docs pass found the emoji rule overstated and an ADR cite on the wrong row. The agent aligned the schema text. Avoidable: state the exact rule, a code point above U+FFFF, from the start.
- **Improvement suggestions:**
  - P1: name the exact counting rule in the requirement, so the code and the docs share one wording.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent split a 26-word sentence.
- **Inherited failures:** none.
