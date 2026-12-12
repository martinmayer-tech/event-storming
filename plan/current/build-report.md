# Build report - 0000088-export-case-variant-ids

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 1.
  - The ship check flagged the living docs after the manifest changed. Avoidable: cite the ADR in each living doc with the manifest change.
- **Improvement suggestions:**
  - P1: list the living docs edits in the plan when a manifest changes.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.
