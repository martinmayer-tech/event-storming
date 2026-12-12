---
title: "Security Report - 0000035-tutorial-progress-rate-limit"
summary: "Security review of the tutorial progress write limit."
---
# Security Report - 0000035-tutorial-progress-rate-limit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Unlimited progress writes let a member flood PostgreSQL | `src/sync-server/src/canvasApi.ts`, `putTutorialProgress` | Medium | Mitigated. 20 writes per person and canvas in 10 s. A refused write reads no body and runs no query. |
| The limiter map could grow with many people and canvases | `src/sync-server/src/rateLimit.ts` | Low | Mitigated. A sweep once per window drops keys with no write in the window. A key holds at most 20 times. |
| Several server processes would each allow the full limit | `src/sync-server/src/index.ts` | Low | Not mitigated. One process serves a canvas today (A-001). |
| A client stuck on 429 retries forever | `src/canvas-web/src/tutorialProgress.ts`, `drain` | Low | Mitigated. It sends at most one call per 10 s, under the limit. |

- Injection points: none new. The limiter key joins the checked canvas id and the verified token subject with a newline. The canvas id pattern allows no newline, so each key names one pair.
- Credential handling: unchanged.
- Path traversal: none.
- Dependency risk: no new dependency.
- Data exposure: the 429 body holds only `rate-limited`.

## Overall risk

Low. No critical or high finding.

## Risk register cross-check

- R-001 (flood): mitigated by REQ-001.
- R-002 (lost step): mitigated by REQ-002.
- R-003 (map growth): mitigated by the sweep.
