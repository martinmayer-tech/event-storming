---
title: "Requirement: REQ-001 - The team page"
summary: "Owners and Admins manage the people of the team from a page in the app."
status: "active"
version: "0.25.0"
---
# Requirement: REQ-001 - The team page

**Feature:** 0000155-admin-centre
**Source:** US-001
**Priority:** must-have

## User Story

As an Owner or an Admin, I want a page that manages the team. Then I need no script or API call.

## Functional Requirements
- The user menu shows **Team** to Owners and Admins.
- The page lists each person with name, user name, email, team role, and state.
- The page adds a person, edits a person, removes a person with an inheritor, and restores a person.
- The page resends the set-up email to a person who has not finished set-up.
- The page offers only the changes that the caller's team role allows.

## Acceptance Criteria
- [ ] AC-1: an Owner sees the team
  - Given an Owner
  - When they choose **Team** in the user menu
  - Then the page lists every person with role and state
- [ ] AC-2: the page changes people
  - Given an Owner or an Admin on the team page
  - When they add, edit, remove, or restore a person they may manage
  - Then the page sends the change and shows the new list
- [ ] AC-3: the page follows the caller's role
  - Given an Admin
  - When the page loads
  - Then it offers no action on an Owner or an Admin, and no team role but Member
- [ ] AC-4: a Member sees no team page
  - Given a Member
  - When they open the menu or go to `/team`
  - Then the menu holds no **Team** link, and the page says that only Owners and Admins manage the team

## Dependencies
- ADR-0171

## Input Validation

- [ ] Input source: the add and edit forms
- [ ] Allowed character pattern: the server's user name, email, and name rules. The page sends the values and shows the server's refusal
- [ ] maximum length: user name 64, email 254, names 64
- [ ] Failure behaviour: the page shows the refusal in plain words and keeps the form
- [ ] Logging policy: the page logs nothing
