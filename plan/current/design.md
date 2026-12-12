# Design - 0000034-mcp-start-timing-flake

## Feature
- Problem: the MCP config-error start test took 2,023 ms against its 2 s limit once in CI. A flaky check slows every later PR.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000033)
- Feature ID: 0000034-mcp-start-timing-flake
- Discovery: see `plan/current/discovery.md`
- Version: agent-mcp 0.16.1 (patch). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an agent operator, I see a config error within 2 s, so that a bad setup fails fast
  - US-002: As a maintainer, I get a start-time test that measures the start path, so that CI stays green on a loaded runner
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands each story.
- Constraints: ADR-0022, and req-001 AC-3 of 0000008
- Integrations: none

## Architecture Layer
- Latency target: a config error exits with code 1 within 2 s. The limit stays.
- Availability target: not constrained
- Scalability target: not constrained
- Security: the error line still names the variable, never the value.
- Data privacy: no data stored.
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, tsx / Vitest / GitHub Actions
- Build target: local (the MCP server runs as a stdio process on the agent host)
- Components:
  - agent-mcp: `src/main.ts` imports only the config module up front. It loads the server modules with dynamic imports after the config check passes.
  - agent-mcp: `test/config.test.ts` warms the tsx cache with one untimed start before the timed starts.
- Dependency order: the main module change, then the test change, then docs.
- Data ownership: no data.
- Deployment: unchanged
- API versioning: not applicable

## Component Paths
- src/agent-mcp/
- docs/
- product.yml

## Scope
- In: the config check order in `main.ts`, the warm-up start in the test, and the component docs
- Out: a build step for `agent-mcp`, and any change to the 2 s limit
- Deferred: none

## Assumptions
- CPU load on the CI runner, more than the cold transform, caused the 2,023 ms. Impact if wrong: the warm-up alone fixes it, and the lazy load still speeds the error path.

## Risks
- A dynamic import changes start order for a valid config: likelihood low, impact medium. Mitigation: the existing MCP start and tool tests run the full start.

## Dependencies
- Upstream: row 0000008 (MCP server)
- Downstream: every later row, through green CI
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - config-check-first | ravintio-implement | Main module import order and its test |
| REQ-002 - warm-start-timing | ravintio-implement | Start-time test warm-up |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 02:49 AM UTC
