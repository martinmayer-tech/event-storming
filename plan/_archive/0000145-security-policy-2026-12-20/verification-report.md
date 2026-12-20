# Verification Report - 0000145-security-policy

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: a private route exists | Vitest | verified | repo/security-policy.test.ts: the policy links to the private form, and the README links to the policy. `gh api` reports `{"enabled":true}`. |
| AC-2: open weaknesses stay private | Vitest | verified | repo/security-policy.test.ts: the maintainer rule names the draft advisory, the backlog, the roadmap, issues, and pull requests |
