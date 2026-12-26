# Verification Report - 0000160-support-requests

## Started

- The sync server suite ran with PostgreSQL, Keycloak 26.4, and Mailpit. The canvas-web suite, lint, and type checks also ran. The mailer sent a real message to Mailpit.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: an Owner asks support with reasons | Vitest on the API and the page | verified | A non-Owner gets 403, a target who is not an Owner gets 400, short reasons get 400, and a second request gets 409 |
| AC-2: the server emails each request | Vitest with a fake mailer and a fake SMTP server | verified | The mail goes to the support address with both names, the reasons, and the request id |
| AC-3: the row waits for support | Vitest on the page | verified | The row reads **Waiting for support**, and **Withdraw request** removes the request |
| AC-4: the script decides | Vitest on the script | verified | Approval removes or demotes the Owner, a stale request changes nothing, and both outcomes email the Owner who asked |
