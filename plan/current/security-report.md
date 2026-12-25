# Security Report - 0000155-admin-centre

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The page hides actions by the same rules as the server, and the two could drift | `src/canvas-web/src/teamApi.ts` | low | The API checks every call. Tests on both sides cover the rules |

- The page renders names and emails as text, never as HTML.
- A Member's page asks for nothing but `/team/me`, so it never loads the people list.
- The page sends the access token only to the configured API base, as the other clients do.
- The page logs nothing.

## Risk register cross-check

- An Admin sees a button the API refuses: mitigated. The page shows the refusal in plain words.
- Removal by mistake: mitigated. The dialog names the effect and the inheritor, and Restore turns the account back on.

## Overall risk

Low. No critical, high, or medium finding.
