# REQ-001: Opportunity and value kinds in the model

## Acceptance criteria

- AC-1: `STICKY_KINDS` holds `opportunity`, `value-created`, and `value-destroyed` after `hotspot`, so stored kinds keep their places.
- AC-2: Big Picture and Process Modelling offer the three new kinds. Software Design offers every kind.
- AC-3: the canvas JSON schema, the OpenAPI `StickyKind` enum, and the MCP sticky tools accept the new kinds.
- AC-4: the perf seed keeps the first eight kinds, so the paired perf numbers stay comparable.
