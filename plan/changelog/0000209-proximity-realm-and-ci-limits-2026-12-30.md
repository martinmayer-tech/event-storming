# Changelog (0000209-proximity-realm-and-ci-limits, 30 Dec 2026)

**Feature:** Proximity realm and CI time limits
**Version:** 0.58.0
**PR:** [#249](https://github.com/martinmayer-tech/event-storming/pull/249)

## What changed

- The server realm holds `event-storming-backend`, the backend's proximity client, with the audience mapper and no right (ADR-0213).
- `deploy/server/proximity-setup.sh` adds both realm parts to a running realm. A client that exists keeps its secret, and the script checks the settings against it.
- `setup.sh` writes `PROXIMITY_CLIENT_SECRET` and leaves `PROXIMITY_PUBLIC_URL` empty. Setting the address turns voice and chat on.
- "Turn on voice and chat" in `deploy/server/README.md` covers the outage order, the checks, the undo, and updates of the service.
- Every CI job has a time limit, and each browser install stops after 5 minutes with one retry.
- CI keeps the built proximity image under the pinned commit, so a hit pulls nothing from `public.ecr.aws`.
- The pin moved to 46b31dd, and `vendor/` holds the SDK 0.88.1. Only its version field changed.
- `PROXIMITY_CONTEXT` lets the proximity repository's CI build its own change.
- The Voice and Chat panels say when the space is full, or when a person holds too many tabs. Voice lists each person once.
- An agent name that holds `@` shows as "Agent" in chat.
- With voice and chat on, the monitor call needs a 401 from the chat address.
- Migration 011 runs again safely, so an update after an undo works.

## Why

The proximity service's guide gives the app both realm parts and the backend's secret, and the server realm lacked the client. A browser install once held a CI job for 38 minutes. Parallel jobs met 429 answers from `public.ecr.aws`.

## Deviations

- The full undo of 0.57.0 ran on no server. Its migration path has a test.

## Validation results

- board-model 570, agent-mcp 320, canvas-web 958, e2e vitest 216, and sync-server 752 with 8 skipped.

## Skipped phases

None
