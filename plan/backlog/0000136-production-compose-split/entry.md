---
title: "Backlog Entry: 0000136 - Production Compose without development services"
summary: "Production Compose without development services, from the security scan of 2026-12-19."
status: "open"
priority: "medium"
theme: "deployment"
---
# Backlog Entry: 0000136 - Production Compose without development services

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

The README production voice command layers `deploy/coturn/compose.production.yml` on `docker-compose.yml`. The base file also starts Keycloak in development mode with the test realm and the local default passwords. Its ports bind to `127.0.0.1`. The README warns against a shared deployment of that realm, but nothing enforces it.

A code reading found this. No test has reproduced it.

## Suggested Action

Split the development identity provider from the services that a shared deployment needs. Make the production path require its own issuer and database password, with no defaults.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
