---
title: "Feature brief - 0000231-touch-cursor-centre"
summary: "Bundle 1 of the twenty-second goal: a touch device shares the centre of its view as its cursor, and the username is the one name people see."
---
# Feature brief - 0000231-touch-cursor-centre

## Rows

- 0000231-touch-cursor-centre: a touch device shares the centre of its view as its cursor.
- 0000232-one-name-per-person: one name per person across the board.

## From backlog 0000231

The human tested the live server (0.64.0) on a phone on 2027-01-02:

```text
mouse pointer position doesn't work on mobile. Instead it should track as middle of the viewable screen on that device.
```

```text
otherwise it jumps all over as the user gestures on the screen
```

On a touch-only device, share the board point at the centre of the visible board as the cursor. Update it on each pan and zoom. Allow for the on-screen keyboard. Never share the touch point. Keep mouse and pen behaviour unchanged.

## From backlog 0000232

One account showed as `Martin-Test002` on its voice icon and as `mjm-test002` in the people list and chat. The human decided on 2027-01-02:

```text
suggest usernames across the board
```

The username is the display name everywhere: the people list, voice icons, chat, history, and mentions. The first and last name show on the Team page and may show in a tooltip. The subject id stays the key, so renames from ADR-0234 still follow.
