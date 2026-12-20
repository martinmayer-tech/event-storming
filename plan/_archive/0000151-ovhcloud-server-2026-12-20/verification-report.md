# Verification Report - 0000151-ovhcloud-server

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. Terraform 1.17.3 checked the files against a mock of OVHcloud.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: the order is the right one | Terraform test | verified | server.tftest.hcl: the smallest 2027 server, in the UK, with Ubuntu 24.04, paid by the month |
| AC-2: the server takes keys only | Run in a container | verified | In Ubuntu 24.04 with a real SSH server, a password worked before `prepare.sh` and failed after it. The key still worked, and `ufw` opened port 22 only. |
| AC-3: nobody gets locked out | Vitest | verified | server.test.ts: root, a person with no key, and a wide range each got a refusal before any change |
