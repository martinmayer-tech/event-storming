# Verification Report - 0000137-coturn-upgrade

## Started

- coturn and the certificate reload service: started from the merged production files under a separate Compose project.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Supported release | Vitest and a running relay | verified | `coturn-start.test.ts`. coturn 4.19.2 logged no unknown option, served TLS 1.3, and loaded a new certificate. |
| AC-2: Blocked peers | Vitest and a running relay | verified | `turn-production.test.ts`. coturn answered 403 for private and special-purpose peers, and relayed 12 of 12 messages to a public address. |
| AC-3: Relay quotas | Vitest and a running relay | verified | `turn-production.test.ts`. A person over the quota got 486. |
