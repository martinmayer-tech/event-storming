# REQ-001: The sign-in pages match the app

The human approved a new app UI, and its SignIn artboard covers the sign-in pages. Those pages came from the identity service and looked and read like it.

## Acceptance criteria

- AC-1: the sign-in page uses the EventStorming theme in both realms. `team-setup.sh` sets it on a realm that already exists.
- AC-2: a wrong password shows one alert above the form. The fields point to it, and the password field shows the error state.
- AC-3: a first sign-in asks the person to set a password, with labelled fields and an error under each field.
- AC-4: no page names the identity service or shows its logo. Forgot password, verify email, an expired or used link, and the info and error pages use the theme too.
- AC-5: the theme uses the token values of the app.
- AC-6: the theme serves Inter and Space Grotesk itself, with their Open Font License, and loads nothing from another host.
- AC-7: every page meets WCAG 2.2 AA: labelled inputs, announced errors, 4.5:1 text contrast, and a visible focus ring.

## Out of scope

Turning on password reset in production. A dark theme. The account console of the identity service, which the app never links to.
