---
title: "ADR 0179: Design tokens and the restyled team pages"
summary: "canvas-web holds the shared design tokens, serves its fonts itself, and styles base controls, the team page, the block page, and the user menu with them."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0179 - Design tokens and the restyled team pages

**Feature:** 0000163-design-tokens
**Decided by:** the agent, from the design the human approved
**Date:** 2026-12-27T06:00:00Z

## Context

The human approved a new app UI in `plan/design/ui-handoff.md`, with artboards in `plan/design/prototype/`. ADR-0178 splits it into roadmap rows. This row lays the ground that every later row uses. It also restyles the pages that no later row owns: the team page (ADR-0171), the block page (ADR-0176), and the user menu.

The page sends a strict policy (ADR-0155). It allows fonts from the app's own origin only, so the page can't load Google Fonts.

## Decision

- `src/canvas-web/src/tokens.css` declares the handoff's shared names as CSS custom properties, with the light values. `main.tsx` imports it once, before `styles.css`. The light theme ships alone.
- The app serves Inter 400, 500, and 600 and Space Grotesk 500 and 600 from the `@fontsource` packages, pinned at 6.0.0. Vite bundles their `woff2` files and never inlines one as a data URL, so `font-src 'self'` holds. Each font falls back to `system-ui`.
- `public/licences/` ships the Open Font License text of each font with the build.
- `styles.css` adds base controls under `es-` classes. They cover buttons, inputs, selects, text areas, radio cards, a segmented control, a scrim, dialogs, and badges. The board keeps its own look until its own row restyles it.
- The focus ring everywhere becomes a 2 px accent outline with a 2 px offset, and the body font becomes Inter.
- `AppHeader` shows the app mark and name, linked to `/`, then the account controls. The team page passes the user menu into it. The block page works signed out, so its header holds no account controls.
- The team page follows the Team artboard. It shows one row per person with a role badge, a state mark, and the board count. A row with no action names the reason, such as "Only an Owner can change an Owner."
- The state mark differs in shape as well as colour: a filled dot for active, a ring for waiting, and a dash for removed. The state text stays beside it.
- Add, edit, remove, and ask-support open as modal dialogs over a scrim. The page behind takes `inert`. The first field takes focus, Tab stays inside, Escape closes, and focus goes back to the opening button.
- The inheritor choice becomes radio cards, one per confirmed Owner or Admin, with the role beside each name.
- One **Ask support** button replaces the two ask buttons. The dialog asks which request to send, removal or a role change. The request it sends is the same as before (ADR-0175).
- Every rule of ADR-0174 to ADR-0176 stays as it was. This change leaves `teamApi.ts` and the server as they were.

## Accessible names

These names changed with the UI. Every other name stays.

| Before | After |
|--------|-------|
| Button **Ask support to remove {user}** and **Ask support to change the role of {user}** | Button **Ask support about {user}**, then a choice in the dialog |
| Dialog **Ask support to remove {user}** | Dialog **Ask support about {user}** |
| Select **Inheritor** | Radio group **Who takes over {user}'s {n} boards?** |
| Add form on the page, button **Add person** | Button **Add a person** opens the dialog, button **Add and send the email** submits |
| Dialog button **Remove** | Dialog button **Remove {user}** |

## Alternatives considered

- Global element styles for buttons and inputs. They would restyle the board before its own row, and break its layout.
- The native `dialog` element with `showModal`. jsdom lacks it, so the unit tests could not drive the dialogs. The page gets the same result from `inert`, `aria-modal`, and its own focus handling.
- Committed `woff2` files. The packages carry the same files and licence, and an update is one version bump.
- The artboard's **Edit name or email** label on another Owner's row. The button keeps **Edit**, so its accessible name **Edit {user}** still holds the visible text.

## Consequences

- Later rows use the token names, the base classes, and `AppHeader`.
- The add form refusal now shows in its dialog rather than at the top of the page.
- The bundle gains 32 `woff2` files. A browser fetches only the subsets that the page's text needs.
