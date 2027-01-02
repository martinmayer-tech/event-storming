---
title: "ADR 0239: The username is the one name people see"
summary: "Voice icons show the username, as every other view does. The full name from the verified claims rides awareness in place of the first name, and shows only in the avatar tooltip."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0239 - The username is the one name people see

**Feature:** 0000232-one-name-per-person
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T06:25:38Z

## Context

In a live test at 0.64.0 one account showed under two names. Its voice icon read a first name, while the people list and chat read its username. ADR-0218 chose the first name for voice icons. Since ADR-0234, people pick a username, so both values always exist and differ. The human decided on 2027-01-02:

```text
suggest usernames across the board
```

## Options for the display name

1. **The username everywhere.** It is unique and the person picked it. It is what the human decided.
2. **The first name everywhere.** Two people could share it.
3. **The full name everywhere.** It may not be unique, and some people would rather not show it.

## Options for the first and last name

1. **Drop them from the board.** People who know a colleague by name would lose the link to a username.
2. **Show them in the avatar tooltip.** The awareness user carries `fullName` in place of `firstName`. Only people on the board see awareness, as with the first name today.
3. **Add them to the presence list.** Agents read presence through the MCP server, so agents would see real names.

## Decision

The agent chose option 1 for the display name and option 2 for the first and last name.

- `iconLabel` returns the username. A label longer than 20 code points shows its first 19 and an ellipsis.
- The server joins the verified `given_name` and `family_name` claims into `fullName`. It trims it, cuts it to 64 code points, and drops a name with `@` or with no letter.
- The top-bar avatar tooltip reads `username (First Last)`, or the username alone.
- Mentions do not exist yet. The comment and mention rows 0000250 and 0000251 name people by username.
- The Team page keeps the first and last name beside the username.

## Consequences

- This ADR supersedes the first-name label of ADR-0218.
- One person reads under one name in every view.
- A page at 0.64.0 on a server at 0.65.0 finds no `firstName`, so it shows the username too.
