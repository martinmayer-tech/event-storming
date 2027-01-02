---
title: "Backlog Entry: 0000231 - Touch devices share the centre of their view as the cursor"
summary: "On a phone or tablet the shared cursor doesn't track, so a touch-only device should share the centre of its visible board instead."
status: "open"
priority: "medium"
theme: "mobile"
---
# Backlog Entry: 0000231 - Touch devices share the centre of their view as the cursor

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2027-01-02

---

## Problem

The human tested the live server (0.64.0) on a phone on 2027-01-02 and reported: "mouse pointer position doesn't work on mobile. Instead it should track as middle of the viewable screen on that device."

Each cursor goes out through `onPointer` in `src/canvas-web/src/CanvasPage.tsx`, about line 1502. It calls `session.setCursor` in `src/canvas-web/src/session.ts`. A phone has no hover pointer. Its cursor moves only while a finger is down, then stays wherever the last touch ended, or never shows at all. So on a phone, the cursor tells the others nothing about where that person is looking. The human added a reason.

> otherwise it jumps all over as the user gestures on the screen

A cursor that follows each touch leaps between taps, drags, and pinches.

## Suggested Action

On a touch-only device (`(pointer: coarse)` with no fine pointer), share the world point at the centre of the visible board as the cursor. Update it on each pan and zoom through the existing awareness pacer in `src/canvas-web/src/awarenessPacer.ts`. Allow for the on-screen keyboard and the panels that cover part of the view. Never share the touch point itself, so the cursor doesn't jump as the person gestures. A held sticky already shows its own outline to others. Keep mouse and pen behaviour unchanged.

## Why Deferred

The human asked for it to be logged, not built now.
