# Security policy

## Report a weakness

Report a weakness in private through the [GitHub report form](https://github.com/martinmayer-tech/event-storming/security/advisories/new). Only you and the maintainers can read the report. Never open a public issue or pull request for it.

Include these details:

- The version, from the `version` line in `product.yml`
- The steps that show the weakness
- What an attacker gains, and the access they need first

## Supported versions

Only the latest version on `main` gets fixes.

## Scope

The policy covers the code in this repository and the production settings in `deploy/`. The test realm in `deploy/keycloak` holds published passwords by design, so never use it outside local tests.

## For maintainers

Keep a weakness private until its fix merges (ADR-0162).

1. Open a draft advisory on GitHub, and describe the weakness there.
2. Keep it out of the backlog, the roadmap, issues, pull requests, branch names, and commit messages.
3. Build the fix in the private fork that the advisory offers.
4. Merge the fix, then publish the advisory. From then on, the changelog can name the weakness.
