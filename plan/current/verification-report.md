# Verification report (0000124)

Started: `pnpm perf:load` with Keycloak on 8080 and a memory sync server on 1242. The suite stops the server when it ends.

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: load run | CLI | verified | 50 people and 10 agents, 5 rounds. Person p95 184.9 ms, agent p95 117.0 ms. All copies agree in 210 ms, 240 stickies, 0 differ. Exit 0. |
| REQ-001 AC-2: options checked | CLI | verified | `LOAD_AGENTS=21 pnpm perf:load` fails with `RangeError: agents must be a whole number from 0 to 20`. |

Earlier runs on the same host: 20 people reached a person p95 of 136.6 ms. 100 people reached 444.7 ms and still converged with 0 copies differing.
