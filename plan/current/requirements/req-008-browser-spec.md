# REQ-008: Browser spec

## Acceptance criteria

- AC-1: `agent-tokens-batches.spec.ts` issues a team token, builds a board through it, and keeps and undoes its batch in the browser.
- AC-2: the spec revokes the token on the admin page, and the token then gets 401. axe-core finds no serious issue.
