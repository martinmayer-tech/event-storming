# Execution plan - 0000155-admin-centre

## Units

| Unit | What it delivers | Tests |
|------|------------------|-------|
| U1 | `teamApi.ts`, the client for `/api/v1/team`, and the role rules of the page | `team-api.test.ts` |
| U2 | `TeamPage.tsx`: the list, the add and edit forms, and the remove, restore, and resend actions | `team-page.test.tsx` |
| U3 | The **Team** link in `UserMenu`, and the `/team` route in `main.tsx` | `team-link.test.tsx` |
| U4 | A Playwright test: alice opens the team page from the menu, and carol sees no link | `src/e2e/tests/team.spec.ts` |
| U5 | Docs: the purpose file, the README, the component files, and the coverage tables | prose and docs checks |

## Order

U1, then U2, then U3, then U4, then U5. Each code unit starts with a failing test.
