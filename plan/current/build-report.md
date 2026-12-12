# Build report - 0000084-lone-surrogate-storage

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while the suite and Playwright ran.
- **Self-corrections:** 3.
  - Two ADR cites pushed `docs/api-index.md` over its word limit. Avoidable: add one cite per file that sits at its limit.
  - Lint refused a NUL inside a regular expression. Avoidable: run lint before the P2 commit.
  - The docs pass restored the export row wording and moved a cite. Avoidable: test each trim against its meaning.
- **Improvement suggestions:**
  - P2: run `pnpm -s lint` with the affected tests in each cycle.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent dropped a cite and trimmed a word in `docs/api-index.md`.
  - Rework: REQ-001 (U1): the agent kept the NUL check out of the pattern.
- **Inherited failures:** none.
