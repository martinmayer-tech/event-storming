---
title: "Discovery - 0000101-token-rate-limit-doc"
summary: "Raw findings before the self-check for the agent token rate limit claim."
---
# Discovery - 0000101-token-rate-limit-doc

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000100 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #102 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.55`. e2e `0.24.3`.
- `docs/agent-api.md:467` and `README.md:327` say the server sets no rate limit per token.
- `src/sync-server/src/chat.ts:14-16` allows 10 chat messages per actor in 10 s on one canvas. An agent token is one actor.
- `docs/agent-api.md:278` and `:330` already state the chat limit, so the page contradicts itself.
- A probe (hunt pass 10, `ratelimit.mts`) sent 11 chat messages with one agent token. The 11th got 429 `rate-limited`.
- Tutorial progress also limits writes, but it takes OIDC tokens only.
- `src/e2e/repo/` holds the repo-wide doc guards (ADR-0075, ADR-0116).
- Backlog: empty.
- Repo instructions: none.
