---
title: "Acceptance Evidence - 0000005-human-auth"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000005-human-auth

**Decision:** accepted by the agent. All 18 criteria pass in the running app. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. `jose` for JWT and `pg` for raw SQL match the Node.js prefer list. |
| Semantic coverage | pass. Each of the 18 criteria maps to a test named by its requirement. |
| Lint | pass |
| Typecheck | pass |
| Build | pass |
| Tests in a clean clone with PostgreSQL | pass. 258 Vitest cases before the P3 fixes. |
| Full suite after the P3 fixes | pass. 259 Vitest cases, and 34 of 34 Playwright runs over 2 repeats. |
| `pnpm audit` | pass. No known vulnerabilities. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The inherited `import-sync` failure no longer occurs. |

The run took 2 rework cycles, both on REQ-004:

- S-001: a removal during the role lookup missed the connection.
- The open **Share** panel left the viewport for a short canvas id.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1, AC-2 | `src/canvas-web/test/auth.test.tsx:40`, `:88`, and `src/e2e/tests/access.spec.ts:50` |
| REQ-001 AC-3 | `src/canvas-web/test/auth.test.tsx:81` |
| REQ-002 AC-1 to AC-3 | `src/sync-server/test/sync-server.test.ts:170`, `:176`, `:197`, and `src/sync-server/test/auth.test.ts` |
| REQ-003 AC-1 to AC-3 | `src/sync-server/test/access.test.ts:28`, `:60`, `:193`, `src/sync-server/test/sync-server.test.ts:222`, and `src/e2e/tests/access.spec.ts:61` |
| REQ-004 AC-1 to AC-3 | `src/sync-server/test/api.test.ts:154`, `:198`, `:246`, `src/sync-server/test/access-race.test.ts`, and `src/e2e/tests/access.spec.ts:72`, `:123` |
| REQ-005 AC-1 to AC-3 | `src/sync-server/test/sync-server.test.ts:253`, `:272`, `src/canvas-web/test/canvas-page.test.tsx:143`, and `src/e2e/tests/access.spec.ts:100` |
| REQ-006 AC-1 to AC-3 | `src/sync-server/test/sync-server.test.ts:287`, `:314`, `src/sync-server/test/api.test.ts:439`, `:477`, and `src/e2e/tests/access.spec.ts:138` |

## Security

- No critical or high finding. The overall rating is medium.
- S-001 (medium) no longer holds. An access version closes a connection whose access changed during its role lookup.
- S-002 (medium) stays open. The first signed-in opener of a canvas from row 0000004 becomes its owner. ADR-0014 accepts this for the local product.
- S-003 (medium) holds for local runs and CI only. The Compose stack carries test identity settings: an `admin` default password, `start-dev`, test users, and brute-force protection off.
- S-004 (medium) stays open. No canvas quota or rate limit exists.
- S-005 to S-012 are low. The security report lists each one with its location and action.

## Execution

- The agent ran the sync server against PostgreSQL 16 and Keycloak 26.4, and canvas-web under Vite in Chromium.
- Real Keycloak sign-ins covered alice, bob, and carol. A token renewed after 247 s and the page stayed connected.
- Bad, forged, wrong-audience, and expired tokens each got `invalid-token`. A 2 s token closed with code 4401 and reconnected.
- Ten simultaneous first opens each gave one owner. Membership survived a restart.
- A removal closed the editor's connection in 57 ms. The API returned 400, 401, 403, 404, and 409 as specified.
- The server dropped a viewer's update. The viewer page offered no edit control and exported the shared sticky.
- A foreign origin got the `origin` refusal and a 403 with no CORS headers. Unset settings exit with `auth-config-missing` and `origin-config-missing`.
- No criterion is not-verifiable.

## Docs edit pass

- 31 changed docs, 1 cycle, 5 fixes.
- `prose-check.mjs` exit code 0. `docs-check.mjs` exit code 0.
