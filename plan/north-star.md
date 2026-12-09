---
title: "North Star"
status: "active"
speed: "standard"
---
# North Star

> The human writes this file. A few loose lines are enough. The agent plans, builds, and merges features towards it without a human gate. The agent stops only for a real risk or a north-star conflict.

## Goal

Build an infinite canvas web application for real-time interaction between multiple users simultaneously. Collaborators can be human and/or digital agents. Each canvas is for the creation of a event-stormed map of a system. The map documents the way it works, the underlying technology and the pain points. Follow the guidance available at https://www.eventstorming.com/

## Limits

- Do not end the turn while a `planned` or `active` roadmap row remains.

## Quality bar

Pack defaults

## Status

`status` in the front matter takes `active` or `achieved`. The agent sets `achieved` when the roadmap holds no planned feature. Set it back to `active`, and extend the goal, to restart the loop.

`speed` takes `standard` or `fast`. A missing or unknown value counts as `standard`.
