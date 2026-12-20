---
title: "ADR 0162: Private security reports"
summary: "People report a weakness through a private GitHub advisory, and an open weakness stays out of public files."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0162 - Private security reports

**Feature:** 0000145-security-policy
**Decided by:** agent
**Date:** 2026-12-20T05:15:18Z

## Context

The repository is public and had no security policy. A finder had no private way to report a weakness. Our own scan filed nine weaknesses as public backlog entries before their fixes. All nine fixes are in version 0.24.93.

## Decision

- The human keeps the repository public and keeps the old backlog entries, because each weakness has a fix.
- GitHub private vulnerability reporting is on.
- `SECURITY.md` names that form as the only way to report a weakness.
- A weakness with no fix goes into a draft advisory. The backlog, the roadmap, an issue, and a pull request name it only once the fix merges.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Make the repository private | Hides all entries | People lose access to the code, and copies remain | The human chose to stay public |
| Delete the old entries | Less to read | Git history keeps them | It hides nothing |
| Report by email | No GitHub account needed | It publishes an address | GitHub keeps the report and the fix in one place |

## Consequences

**Positive:**
- A finder has a private route.
- A public file never names an open weakness.

**Negative:**
- A finder needs a GitHub account.
- A security fix has less public text while the work is open.
