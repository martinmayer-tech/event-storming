---
title: "ADR 0180: Sign-in theme"
summary: "An EventStorming login theme makes the sign-in pages match the app, with the app's tokens and fonts, and no page names the identity service."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0180 - Sign-in theme

**Feature:** 0000164-sign-in-theme
**Decided by:** the agent, from the design the human approved
**Date:** 2026-12-27T07:20:00Z

## Context

People sign in on pages that the identity service draws, not the app. Those pages looked and read like the service, not like EventStorming. The design handoff gives them their own artboard, `SignIn.dc.html`, with three states: sign in, a wrong password, and set your password. ADR-0173 added an email theme in the same folder, so the mount and the realm setting already exist for emails.

## Decision

- A login theme, `deploy/keycloak/themes/eventstorming/login`, extends the base login theme. The base theme brings every page and its logic but no look, so nothing of the old style shows.
- Four templates replace their base pages:
  - `template.ftl` lays out every page: a dark dotted brand panel with sticky shapes and the pitch, and the form on the right.
  - `login.ftl` shows a wrong password as one alert above the form.
  - `login-update-password.ftl` names its button **Save password and continue** and hides a warning that repeats the lede.
  - `info.ftl` states the message once and lists the next steps.
- A fifth, `login-page-expired.ftl`, gives each link text that names where it goes.
- Every other page keeps its base template. The style sheet and `messages_en.properties` style and reword them. That covers forgot password, verify email, an expired or used link, and the error page.
- The form fields keep the ids and names of the base pages, such as `username`, `password`, `kc-login`, and `password-new`. The sign-in helpers and the rehearsal still find them.
- `css/login.css` copies the token values of `src/canvas-web/src/tokens.css`, and a test keeps them equal. The theme can't import the app's file, because the identity service serves it from another host.
- The theme serves Inter 400, 500, and 600 and Space Grotesk 500 and 600 itself, in the Latin and Latin Extended subsets. The same `@fontsource` files as the app sit in `resources/fonts`, with their Open Font License in `resources/licences`. No page loads a font from another host.
- The stickies on the brand panel take the board's outline: `#1a1a1a` at 35% alpha, 1 px. Their shadow sits 5 px right and 6 px down, as on the board. It uses black at 60% alpha, because the board's 40% shadow doesn't show on the dark panel.
- Accessibility:
  - Every input has a label.
  - The wrong-password alert takes `role="alert"`, and both sign-in fields point to it with `aria-describedby`.
  - The password field takes `aria-invalid`, as in the artboard. Each set-password error sits under its own field, with `role="alert"`.
  - The show-password button reads **Show** and **Hide**, and its label names the field.
  - Focus is the app's 2 px accent outline with a 2 px offset.
- A window narrower than 860 px keeps the name and the pitch above the form and drops the stickies.
- Both realms set `loginTheme` to `eventstorming`. Both Compose files already mount the whole theme folder. `team-setup.sh` sets the theme on a realm that already exists.

## Wording

| Page | Before | After |
|------|--------|-------|
| Sign in | Sign in to your account | Sign in |
| Wrong password | Invalid username or password. | That username or password doesn't match. Try again. |
| Set your password | Update password | Set your password |
| Invitation link | Perform the following action(s) | Finish setting up your account |
| Used link | Action expired. Please continue with login now. | This link has expired or was already used. If you already chose a password, sign in with it. |
| Error | We are sorry... | Something went wrong |

## Alternatives considered

- Extending the `keycloak.v2` theme. It brings PatternFly and its own look, which the theme would then fight in every rule.
- A copy of every base template. Each upgrade of the identity service would need a merge of every copy.
- Turning on password reset, which the artboard shows. Production keeps it off, as before. The theme still styles the forgot-password page, and the link shows only where a realm allows reset.
- Red borders on both sign-in fields after a wrong password. The artboard marks the password field alone, and the alert names both.

## Consequences

- An existing server needs `git pull`, `team-setup.sh`, and a restart of the identity service to show the theme.
- A new version of the identity service can rename a template variable or a message key. The sign-in spec runs against the real service in CI, so CI catches a broken page.
- The token values live in two files. A test fails when they drift.
