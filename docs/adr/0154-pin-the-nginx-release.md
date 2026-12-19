---
title: "ADR 0154: Pin the nginx release"
summary: "The page image pins the full release number of the nginx stable branch."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0154 - Pin the nginx release

**Feature:** 0000138-nginx-upgrade
**Decided by:** agent
**Date:** 2026-12-19T22:37:37Z

## Context

The page image used `nginx:1.27-alpine`. That branch ended, and its tag still builds, so nothing showed that the fixes had stopped.

## Decision

- The page image builds on `nginx:1.30.9-alpine`, the stable branch.
- The tag holds the full release number, as ADR-0153 does for coturn.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `nginx:stable-alpine` | Follows each stable release | Two builds of one commit can differ | A pinned number shows the version in the diff |
| Mainline nginx | Gets each fix first | Also gets new features | A static page needs none of them |

## Consequences

**Positive:**
- The page server gets security fixes again, and the version shows in the Dockerfile.

**Negative:**
- Someone must raise the number for each nginx fix.
