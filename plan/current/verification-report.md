# Verification Report - 0000211-rename-agent-tokens

## Started

- Each package's Vitest suite ran, with the PostgreSQL tests on a scratch database.
- Playwright ran the rename specs and took the screenshots against a local build.
- CI runs every suite for the pull request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: rename routes and their rules | Vitest on both stores | verified | agent-tokens.test.ts, agent-api.test.ts, and team-agent-tokens-api.test.ts |
| REQ-002: every place shows the name, as ADR-0215 says | Vitest | verified | agent-api.test.ts, presence.test.ts, workshop.test.ts, and author-names.test.tsx |
| REQ-003: the rename form in both lists, with axe-core | Vitest and Playwright | verified | token-renewal.test.tsx and token-renewal.spec.ts |
| REQ-004: a long name never overflows a sticky | Vitest | verified | author-clip.test.ts and badge-turn.test.ts |
| REQ-005: Chat and Voice while the service is missing | Vitest and screenshots | verified | chat-panel.test.tsx, voice-panel.test.tsx, and the goal20-0212 screenshots |
| REQ-006: the version in the page, the route, and MCP | Vitest and a screenshot | verified | app-version.test.tsx, version.test.ts, server-version.test.ts, and goal20-0213-version.png |
| REQ-007: docs | docs-check and the route table test | verified | canvas-api.test.ts and docs-check.mjs |
| REQ-008: direct and group chat and voice | Vitest, Playwright with the proximity service, and axe-core | verified | conversation-store.test.ts, conversations-api.test.ts, conversations.test.tsx, voice-switch.test.ts, conversation-tools.test.ts, and direct-group-chat.spec.ts |

## Not verified locally

- The Agent tokens page specs fail on this machine because the local team API refuses. The existing 0000201 spec fails the same way. CI runs them against the full stack.
- 0000214 ran in Chromium only. Nobody has tested Safari or Firefox with two spaces in one page.
