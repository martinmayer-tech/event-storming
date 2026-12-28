# Build Report - 0000193-pivotal-events-and-formats

**Run speed:** standard

## Agent assessment

- Scope: the human said that phases and pivotal events differ. The run renames the canvas setting to workshop format and takes the phase label off pivotal events.
- Parallelism: the lead built the board model and the format routes. Three helpers built the MCP tools, the format UI, and the Pivotal events lane.
- Self-corrections: 1. A sync-server test kept an unused user, and lint caught it before the push.
- Stops: none.
- The agent ran no local Playwright or rehearsal. CI judges both.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 6 | 0 |
| docs | inline | 1 | 0 |
