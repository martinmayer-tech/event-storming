# Execution plan - 0000154-editor-invites

## Units

| Unit | What it delivers | Tests |
|------|------------------|-------|
| U1 | A new-only mode for `putInvite` in both access stores | `access.test.ts`, memory and PostgreSQL |
| U2 | The invite rule on the route: editors invite new people, viewers get `not-editor` | `api.test.ts` |
| U3 | The **Share** panel shows the invite form to editors | `share-panel.test.tsx` |
| U4 | Docs: the OpenAPI spec, the purpose files, the README, and the component files | prose and docs checks |

## Order

U1, then U2, then U3, then U4. Each code unit starts with a failing test.
