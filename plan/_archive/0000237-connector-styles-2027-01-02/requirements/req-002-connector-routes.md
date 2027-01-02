---
title: "Requirement: REQ-002 - Connector routes"
summary: "One function draws straight, elbow, and curved routes with heads and labels, and routes elbows around items."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Connector routes

**Feature:** 0000238-connector-routing
**Source:** US-003
**Priority:** must-have

## User Story

As a participant, I see an elbow connector go around the items in its way, and find a new way when an item moves.

## Functional Requirements
- `connectorRoute` returns the points, the curve flag, the label point, and the heads for each style (ADR-0244).
- An elbow route avoids every obstacle box when a way around exists, and falls back to a plain elbow otherwise.
- The page and the board image draw routes from the same function, with the label on a white pill.

## Acceptance Criteria
- [ ] AC-1: an elbow goes around
  - Given two boxes with a third box between them
  - When the router works out an elbow route
  - Then no segment of the route crosses the third box
- [ ] AC-2: routes follow moves
  - Given an elbow connector on the page and an item beside its path
  - When a person drags the item into the path
  - Then the connector draws a new route around it
- [ ] AC-3: the image matches
  - Given a styled, labelled connector
  - When the board image draws
  - Then the SVG holds its route, its heads, and its label text

## Dependencies
- ADR-0203, ADR-0244

## Input Validation

- [ ] Input source: boxes from the board model, never from a request
- [ ] Allowed character pattern: not applicable, the router takes numbers
- [ ] maximum length: 60 obstacles per route
- [ ] Failure behaviour: no path gives the plain elbow
- [ ] Logging policy: none
