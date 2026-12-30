# Changelog (0000210-quiet-compose-and-cache-warm-up, 30 Dec 2026)

**Feature:** Quiet updates and one proximity build per CI run
**Version:** 0.58.0
**PR:** [#252](https://github.com/martinmayer-tech/event-storming/pull/252). The north-star skill sets the link in its post-merge commit.

## What changed

- `compose.sh` gives each optional setting that the settings file lacks an empty value. With a file from before 0000209, Compose prints no warning, and voice and chat stay off.
- `compose.sh up` stops with exit 4 while the stack's network has another subnet, or a container runs on another network. Its message names `compose.sh down`.
- "Update the app" warns about the first update to 0.57.0 or later, and gives the down with no `-v`.
- The guide says that buildx is optional, and names `docker-buildx` for Ubuntu's packages and `docker-buildx-plugin` for Docker's repository.
- A CI job looks up the proximity image once per run, and builds and saves it on a miss. The e2e and compose jobs wait for it.
- The rehearsal starts the databases on an older network first, and checks that `compose.sh` refuses the update until a down.

## Why

The live update from 0.48.0 printed a warning about `PROXIMITY_PUBLIC_URL`. It then left `identity-db` and `postgres` on the old network, so Keycloak stopped. A main run after a pin change built the image in each e2e job, and met a 429 from `public.ecr.aws`.

## Deviations

- Compose 2.40 itself ran on no machine here. Compose 5.8 never printed the warning, so a stand-in for docker shows what Compose gets.
- The rehearsal starts no proximity service, so it does not wait for the cache job.

## Validation results

- e2e vitest 229 of 229. eslint and tsc pass. The rehearsal passed locally.

## Skipped phases

None
