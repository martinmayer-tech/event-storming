---
title: "ADR 0163: Agent attribution settings"
summary: "The repository tells Claude Code to add no attribution lines, so its commits pass the commit check."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0163 - Agent attribution settings

**Feature:** 0000146-claude-attribution-settings
**Decided by:** agent
**Date:** 2026-12-20T05:27:59Z

## Context

The commit check refuses agent attribution lines. Claude Code adds such lines by default, with a link to its session. An agent had to leave them out by hand each time. The human chose to keep the check.

## Decision

- `.claude/settings.json` sets `attribution` with an empty `commit` and `pr`, and `sessionUrl` to `false`.
- Git tracks that one file of the `.claude` folder and ignores the rest.
- The commit check stays as it is.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Allow the session link in the check | Each commit links to its session | The link opens for one person only, and the rule exists for a reason | The human chose to keep the ban |
| Set it in the settings of each person | No tracked file | Each machine and each person must repeat it | The next clone misses it |
| Track the whole folder | One rule | It would publish local settings | Local files stay private |

## Consequences

**Positive:**
- Each clone gets the same setting.
- No agent needs to remember the rule.

**Negative:**
- The pack setup may add hooks to the same file, and that change then shows in Git.
