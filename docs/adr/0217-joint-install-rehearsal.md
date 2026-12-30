---
title: "ADR 0217: A CI job installs the app and the proximity service together"
summary: "A CI job runs the server files of this repository and the shared-server files of the proximity repository at the pin, as both guides install them. It then checks sign-in, a ticket, a space, and chat through Caddy, and the answers and closed ports that the guides list."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0217 - A CI job installs the app and the proximity service together

**Decided by:** human and agent. On 2026-12-30 the human asked for a CI job that runs the real deploy files of both repositories together. A change on either side that breaks the joint install must then fail CI. The agent chose the design.
**Date:** 2026-12-30

## Context

The app runs from `deploy/server/compose.sh` on the fixed subnet `172.30.90.0/24` (ADR-0165, ADR-0213). The proximity service runs as a project of its own, from `deploy/shared-server` of its repository at the pin in `docker-compose.yml`. It joins the app's network, and the app's Caddy routes `chat.` and `media.` to it.

No test ran the two sets of files together:

- The production rehearsal starts the app's server stack without the proximity service (ADR-0164).
- `proximity-full-path.spec.ts` starts the service from the dev Compose file, with test settings and no Caddy.
- The proximity repository rehearses its files against a stub of the app, not the app's own files.

So a change to the realm, the Caddyfile, the network, the settings, or a guide could break a real install. CI would still pass.

## Decision

### The job

- A new CI job, **Joint install with the proximity service** (`joint`), runs on each pull request that changes the app. It also runs on each push to main, with a limit of 15 minutes.
- It loads the proximity image from the CI cache first (ADR-0213). Like the other jobs that start the service, it waits for the job that fills the cache.
- It installs Chromium through the cached browser action (0000217), and runs `pnpm rehearse:joint`.

### The install

`deploy/rehearsal/joint-install.sh` runs the steps of "Turn on voice and chat" in `deploy/server/README.md` as commands. Each step names its number in the guide.

- `setup.sh` writes the settings of a new server, as in the rehearsal.
- The app's steps 2 to 8 run in order. On Linux, step 2 runs the checks of the Compose version, the route, the ports, and the memory.
- Step 7 clones the proximity repository and checks out the pin. The script then runs steps 3 to 8, 10, and 11 of the proximity guide's "Install", as the app guide says.
- The proximity guide edits two files in `nano`. The script writes the same values with `sed`.
- The proximity guide's step 11 builds the image. The script tags the cached image of the pin with the name that Compose expects and starts the service with no build. The cache builds from the same commit and Dockerfile, so the image is the same. A build would pull a base image from public.ecr.aws, which limits pulls.
- Step 4 writes down the version only. A new server holds no data to back up, and the production rehearsal covers backups.
- The script fails as soon as a check of a guide fails, such as `compose.sh config -q` printing anything or the Keycloak check finding a missing part.

### The checks

`src/e2e/rehearsal/joint.rehearsal.ts` runs the install, then the checks of both guides:

- The service log says `service ready`, with the app and `"voice":true`. The service reads the realm's keys with status 200.
- Through Caddy with local certificates, the four public addresses answer 401, 404, 401, and 404, in the order of the guides.
- Port 7881 opens. Ports 7880 and 1300 refuse on the machine's address and on loopback. Only LiveKit publishes ports, and only 7881/TCP and 7882/UDP.
- A token for `event-storming-backend` from the public realm holds the role `backend` at `/api/v1/me`.
- Two people sign in on the board. Each page gets a ticket from the sync server with the public chat address, and opens a socket to the chat host. A chat message of one reaches the other.

### Hosts and certificates

The job follows the production rehearsal. Caddy signs its own certificates with `local_certs`, on port 8543 of loopback. Chromium maps the names to loopback and trusts the key of Caddy's authority. curl uses `--resolve` and the authority's root certificate. The rehearsal's Compose file keeps coturn and Mailpit on loopback.

The port is not 443, so the media host needs the optional `LIVEKIT_PUBLIC_URL` line of the proximity settings. The app's settings name the port in each address already.

The app runs under its default project name, `event-storming-server`. The proximity guide's network name and its Keycloak check then hold as written.

## Alternatives

- **Extend the production rehearsal.** It already takes about 4 minutes and covers backups, the relay, and restores. One job with both would come close to its limit, and a failure would say less about its cause.
- **Run the job in the proximity repository.** That repository can't see a change to this one until its pin moves. The app's files change more often, and this repository holds the pin.
- **Build the image as the proximity guide says.** It costs minutes and meets the pull limits of public.ecr.aws (0000209).

## Consequences

- A pull request that breaks the joint install fails CI, whether the cause is this repository or a new pin.
- A pull request that changes only Markdown skips the job (ADR-0192), so a guide change alone runs it first on main.
- The job tests a new server, not the update to 0.57.0. The production rehearsal still covers the refusal of an update onto the older network (0000210).
- Voice is not part of the job. It needs a second browser on the relay, which the proximity repository's own rehearsal covers.
- The proximity guide differs from a script in a few places. This repository never edits that one, so the next section lists the changes for its owner.

## Changes the proximity guide needs

These apply to `deploy/shared-server/README.md` at `46b31dd`:

- **Install step 5** opens `nano` and lists no values. For Event Storming, four values change: `SHARED_ENV_FILE`, `PUBLIC_IP`, `TURN_HOST`, and `OIDC_JWKS_URL`. A table or one `sed` command for each would let a script follow the step.
- **Install step 5** also needs a note on `LIVEKIT_PUBLIC_URL`. Its default has no port. A server whose Caddy answers on a port other than 443 must set the optional line.
- **Install step 7** opens `nano` for one field. A `sed` command that replaces `https://example.com` would do the same.
- **"Check the result" step 6** asks for the secret in `event-storming.secret` with mode 600, but gives no command. The app keeps it as `PROXIMITY_CLIENT_SECRET` in its settings. A command such as `(umask 077; sed -n 's/^PROXIMITY_CLIENT_SECRET=//p' /srv/event-storming/deploy/server/.env > deploy/shared-server/event-storming.secret)` would close the gap.
- **"Update"** says to run `git pull` and later `git switch main`. The app guide says never to pull, because the app knows only its pin. The proximity guide should send an app with a pin to that app's guide.
- **Install step 11** builds the image from source. The build pulls a base image from public.ecr.aws, which limits pulls. A published image for each commit would avoid the build.
