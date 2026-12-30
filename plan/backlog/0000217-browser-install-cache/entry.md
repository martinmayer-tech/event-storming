---
title: "Backlog Entry: 0000217 - A browser install that survives a slow package mirror"
summary: "CI installs the Playwright browsers and their system packages from its cache, and a second try waits for the package lock instead of failing on it."
status: "open"
priority: "high"
theme: "quality"
---
# Backlog Entry: 0000217 - A browser install that survives a slow package mirror

**Source feature:** 0000209-proximity-realm-and-ci-limits

**Source phase:** none (CI reruns on PRs 249, 254, and 259)

**Deferral source:** PR 259, run 52814986128

**Date filed:** 2026-12-30

---

## Problem

The browser install step failed and needed a rerun on PRs 249, 254, and 259. Each try of `playwright install --with-deps` stopped after 140 seconds. On a slow package mirror, the first try was still downloading about 190 packages when it stopped. The second try failed within a second, because the stopped try's `apt-get` still held `/var/lib/dpkg/lock-frontend`. So the retry could never help.

I measured the first attempt of the last 30 CI runs, 21 of which installed browsers. The step passed 116 times, with a median of 29 seconds and a slowest of 115 seconds. It failed 7 times, each at 146 to 151 seconds. A cancelled run stopped 3 more.

## Suggested Action

- Cache the Playwright browsers and the package files they need, keyed on the Playwright version, the runner image, and the browsers.
- Let apt retry a stalled download itself, and let a second try wait up to 120 seconds for the package lock.
- Give each try its own limit, and the whole step 8 minutes.
