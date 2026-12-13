---
title: "Discovery - 0000103-progress-body-limit-doc"
summary: "Raw findings before the self-check for the tutorial progress body limit in the agent docs."
---
# Discovery - 0000103-progress-body-limit-doc

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000102 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #104 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.57`. e2e `0.24.5`.
- `src/sync-server/src/tutorialProgress.ts:9` caps a `PUT /tutorial-progress` body at 256 KiB, 262,144 bytes. `canvasApi.ts:351` reads it.
- `docs/agent-api.md` lists "Token and other request bodies" at 4,096 bytes, and its `body-too-large` row omits the progress cap.
- The OpenAPI intro (`openapi.yaml:28-31`) says request bodies take at most 4096 bytes and lists other exceptions, not progress. The operation text at line 794 states 262144 bytes.
- The sync-server contract (`interface-contract.md:298`) states 262,144 bytes.
- A probe (hunt pass 10, `ratelimit.mts`) stored a 6,108-byte progress body with 204.
- `src/e2e/repo/agent-doc-limits.test.ts` holds the agent doc guards (ADR-0117).
- Backlog: empty.
- Repo instructions: none.
