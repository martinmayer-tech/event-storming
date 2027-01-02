# Build report - 0000231-touch-cursor-centre

**Run speed:** fast

## Agent assessment

- Scope: one light run for bundle 1 of the twenty-second goal, rows 0000231 and 0000232, across canvas-web, board-model, and sync-server.
- Scope changes: the awareness field `firstName` became `fullName`, so the avatar tooltip can show the first and last name.
- Known limits: the centre leaves out the keyboard but not a side panel on a phone. Only Chromium runs the phone spec.
- Self-corrections: 9. The prose check refused five commits, and the docs check refused three for word limits. A `git add` with a variable met the hook.
- Stops: none.
- Inherited failures: none. Main CI on b83b1d9f passed.
- Improvement: the throwaway browser stack needs its own Keycloak, as the human's Keycloak refuses the test team secret.
