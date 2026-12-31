---
title: "Feature Brief - Both sets of Git hooks run"
summary: "The secret scan and the pack hooks both run on each commit and push, and a later setup run keeps them."
status: "approved"
version: "0.1.0"
---
# Feature Brief - Both sets of Git hooks run

**Feature ID:** 0000225-hooks-both-sets

## Business Goal

The human ran the pack setup, which pointed `core.hooksPath` at the pack hooks. That turned off the secret scan of ADR-0224. The human asked to fix the hooks, so both sets run and a later setup run keeps them.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Both sets run | As a developer, I want each commit and push to run the secret scan and the pack hooks, so that neither check drops out. | must-have | 1 |
| Setup keeps them | As a developer, I want a later pack setup run to keep both sets, so that I don't have to fix the hooks again. | must-have | 1 |
