# Cost Model - Agent API

**Feature:** 0000007-agent-api
**Version:** 0.7.0

> The feature runs locally and in CI only. It adds a small table, server memory per loaded canvas, and CI test time. No cloud spend applies.

## Summary

| Category | Estimated Monthly Cost | Notes |
|----------|----------------------|-------|
| Compute | 0 | CI runners run the new tests in the existing jobs. The token check is cheaper than a JWT check. |
| Storage | 0 | One `agent_tokens` row of about 200 bytes per token |
| Memory | 0 | The shadow document roughly doubles memory per loaded canvas |
| Network / Egress | 0 | Loopback ports only. The event stream sends one message per change. |
| Third-party Services | 0 | No new service |
| **Total** | **0** | No cloud deployment |

## Compute Costs

| Component | Service | Instance / SKU | Quantity | Unit Cost | Monthly Cost | Scaling Trigger |
|-----------|---------|---------------|----------|-----------|-------------|----------------|
| sync-server token check | Local Docker Compose | Existing container. A SHA-256 lookup with `timingSafeEqual` takes 1.5 to 2.0 µs. An RS256 JWT check takes 100 to 127 µs. | 1 | 0 | 0 | not applicable |
| sync-server update check | Local Docker Compose | Existing container. The shadow check took 0.102 ms p95 at 2,000 stickies in the spike. | 1 | 0 | 0 | not applicable |
| CI Vitest job | GitHub Actions | Existing runner, new integration tests and the update check benchmark | 1 | adds about 1 minute per run | 0 | not applicable |
| CI Playwright job | GitHub Actions | Existing runner, token issue, agent edit, and revocation tests | 1 | adds under 1 minute per run | 0 | not applicable |

## Storage Costs

| Store | Service | Capacity | Unit Cost | Monthly Cost | Growth Rate |
|-------|---------|----------|-----------|-------------|------------|
| `agent_tokens` table | PostgreSQL `pgdata` volume | One row of about 200 bytes per token. At most 20 active tokens per canvas, so about 4 KB per canvas. | 0 | 0 | One row per issued token. Revoked and expired rows stay. |
| Shadow documents | sync-server memory | One shadow per loaded canvas. About 500 KB extra at 2,000 stickies. | 0 | 0 | Freed when the last client leaves the canvas |

## Network / Egress Costs

| Path | Volume | Unit Cost | Monthly Cost |
|------|--------|-----------|-------------|
| Not applicable | 0 | 0 | 0 |

## Third-party Services

| Service | Purpose | Pricing Model | Estimated Usage | Monthly Cost |
|---------|---------|--------------|----------------|-------------|
| Not applicable | Not applicable | Not applicable | 0 | 0 |

## Assumptions

1. GitHub Actions minutes stay inside the free allowance for a public or personal repository.
2. The team runs no cloud deployment in this feature.
3. The `ws` package is open source and adds no licence cost.
4. A local host has the memory for a second copy of each loaded canvas.
