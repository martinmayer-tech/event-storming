# Execution Plan - MCP start timing

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000034-mcp-start-timing-flake
**Version:** 0.16.1
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-config-check-first.md](requirements/req-001-config-check-first.md) | The main module checks its config before it loads any server module |
| [req-002-warm-start-timing.md](requirements/req-002-warm-start-timing.md) | The start-time test measures a warm start against the 2 s limit |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Exit time of a config-error start, warm | under 2,000 ms | REQ-002 AC-1 test |
| NFR-002 | Performance | Server modules loaded on a config error | 0 | REQ-001 AC-1 test |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000034-mcp-start-timing-flake |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Env[Environment] --> Main[main.ts]
  Main --> Config[config.ts]
  Config -->|error| Exit[stderr line, exit 1]
  Config -->|ok| Lazy[dynamic imports: SDK, client, server]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/agent-mcp/src/main.ts` start order | `src/agent-mcp/test/config.test.ts:130`, `:138`, `:147`. The harness spawns `MAIN_PATH` in `src/agent-mcp/test/harness.ts:16`. | U1 |
| Output change: `src/agent-mcp/docs/` | none found in the test folders | U2 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none. U1 adds tests to `config.test.ts` and a probe at `src/agent-mcp/test/fixtures/module-probe.mjs`. | U1 |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `aa73ba4`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/main.ts` | 70ea4c4 | U1 |
| `src/agent-mcp/test/config.test.ts` | 1fc9f0f | U1 |
| `src/agent-mcp/test/fixtures/module-probe.mjs` | new | U1 |
| `src/agent-mcp/test/harness.ts` | 1fc9f0f | U1 (read only) |
| `src/agent-mcp/component.yml` | b6fa8f4 | U2 |
| `src/agent-mcp/docs/test-coverage.md` | aa73ba4 | U2 |
| `src/agent-mcp/docs/quirks.md` | aa73ba4 | U2 |
| `docs/decisions-index.md` | 23f361c | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Config check first and warm start (agent-mcp, REQ-001, REQ-002)

- A probe records each module the child resolves. The new test asserts no SDK or server module on a config error.
- `src/main.ts` moves the server imports behind the config check.
- The config-error block runs one untimed start in `beforeAll`.

### U2 - Living docs

- The agent-mcp manifest, test coverage, and quirks, and `docs/decisions-index.md`.
- `src/agent-mcp/component.yml` moves to 0.16.1 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/main.ts`, `src/agent-mcp/test/config.test.ts`, `src/agent-mcp/test/fixtures/module-probe.mjs` | 1 | U2 describes the U1 change | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/test-coverage.md`, `src/agent-mcp/docs/quirks.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs the U1 change | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- CPU load on the runner caused most of the 2,023 ms. See A-001 in the risk register.
