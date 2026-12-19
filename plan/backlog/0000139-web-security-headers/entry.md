---
title: "Backlog Entry: 0000139 - Browser security headers"
summary: "Browser security headers, from the security scan of 2026-12-19."
status: "open"
priority: "low"
theme: "browser-hardening"
---
# Backlog Entry: 0000139 - Browser security headers

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

`src/canvas-web/nginx.conf` sends no Content Security Policy, framing rule, `nosniff`, or referrer policy. The access token sits in session storage (CW-R5), so a policy would limit the harm from an injected script.

A code reading found this. No test has reproduced it.

## Suggested Action

Add the headers. Build the policy from the configured sync server and identity provider origins, and cover it with a browser test.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
