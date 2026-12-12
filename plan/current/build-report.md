# Build report - 0000083-email-lowercase-length

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while the agent wrote the P3 reports.
- **Self-corrections:** 3.
  - The discovery cited a vague ADR, so the agent named ADR-0085. Avoidable: search the ADRs before the first draft.
  - A contract sentence grew to 26 words, and the prose check refused it. Avoidable: count words before adding a clause.
  - The docs pass restored 2 meanings that word trims had dropped. Avoidable: test each trim against its meaning.
- **Improvement suggestions:**
  - P2: prefer trims that drop an article over trims that drop a condition.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent shortened a 26-word contract sentence.
- **Inherited failures:** none.
