# Verification Report - 0000159-team-rules

## Started

- The sync server suite ran with PostgreSQL, Keycloak 26.4, and Mailpit. The canvas-web suite, lint, and type checks also ran.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: each role manages only the roles below it | Vitest on the API and the page | verified | An Owner gets 403 on another Owner, a self role change gets 409 `self`, and the page shows no action on another Owner |
| AC-2: only a confirmed Owner or Admin inherits | Vitest on the API, Keycloak, and the page | verified | A Member, an unconfirmed Admin, and a disabled Admin get 400 `invalid-inheritor`. The page lists only confirmed Owners and Admins |
| AC-3: no inheritor question without boards | Vitest on the API and the page | verified | A person with no boards goes with an empty body. A person with boards and no inheritor gets 409 `inheritor-needed` |
| AC-4: removal deletes the account | Vitest against Keycloak | verified | The account is gone, restore answers 404, and the same user name joins again with a new id |
