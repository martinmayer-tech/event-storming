#!/bin/sh
# Runs Docker Compose with the files and the settings of the server (ADR-0165), such as:
#   deploy/server/compose.sh up -d --build --wait
#   deploy/server/compose.sh logs -f sync-server
set -eu
cd "$(dirname "$0")/../.."
settings=${SETTINGS_FILE:-deploy/server/.env}
if [ ! -f "$settings" ]; then
  echo "No settings found. Run deploy/server/setup.sh first." >&2
  exit 1
fi
# A settings file from an older version lacks the optional settings added since, such as PROXIMITY_PUBLIC_URL.
# Compose then warns that it can't find them. An empty value keeps each one off, as before, with no warning.
# A value in the settings file or the shell wins.
optional="SMTP_HOST SMTP_PORT SMTP_FROM SMTP_USER SMTP_PASSWORD SMTP_STARTTLS OFFSITE_ACCOUNT OFFSITE_CONTAINER OFFSITE_TENANT OFFSITE_CLIENT OFFSITE_RECIPIENT HEARTBEAT_URL PROXIMITY_PUBLIC_URL PROXIMITY_CLIENT_SECRET VITE_CONNECT_ORIGINS"
for name in $optional; do
  grep -q "^$name=" "$settings" || eval "export $name=\"\${$name-}\""
done
# The page and GET /api/v1/version show the commit of the build (0000213). The images hold no git, so it comes from here.
if [ -z "${APP_COMMIT-}" ]; then
  APP_COMMIT=$(git rev-parse --short=7 HEAD 2>/dev/null || true)
fi
export APP_COMMIT
project=${PROJECT:-event-storming-server}
# 0.57.0 moved the network to a fixed subnet. Compose then makes the network again, but it keeps each healthy
# container that it does not recreate on the old one, so Keycloak can't find identity-db. A down first fixes it.
if [ "${1-}" = up ]; then
  network=${project}_default
  want=$(sed -n 's/^ *- subnet: //p' deploy/server/compose.server.yml)
  have=$(docker network inspect --format '{{range .IPAM.Config}}{{.Subnet}} {{end}}' "$network" 2>/dev/null || true)
  id=$(docker network inspect --format '{{.Id}}' "$network" 2>/dev/null || true)
  stale=
  if [ -n "$have" ] && [ "${have% }" != "$want" ]; then stale="$network uses ${have% }, and this version needs $want"; fi
  for container in $(docker ps --quiet --filter "label=com.docker.compose.project=$project"); do
    networks=$(docker inspect --format '{{range $name, $net := .NetworkSettings.Networks}}{{$name}}={{$net.NetworkID}} {{end}}' "$container")
    case " $networks" in *" none="*) continue ;; esac
    if [ -z "$id" ] || ! echo "$networks" | grep -q "=$id "; then
      stale="${stale:-a running container is on an older network than $network}"
    fi
  done
  if [ -n "$stale" ]; then
    echo "The running stack can't take this update: $stale." >&2
    echo "Run deploy/server/compose.sh down, then run this command again. A down keeps the volumes, so no data goes." >&2
    exit 4
  fi
fi
# A version of the app whose proximity contract the live service doesn't speak would break voice and chat
# (ADR-0220). With voice and chat on, up refuses until the service is new enough. PROXIMITY_CHECK=skip overrides it.
# The check can't run while voice is off or the sync server is down, and then up goes on.
if [ "${1-}" = up ] && [ -x deploy/server/check-proximity.sh ] && [ "${PROXIMITY_CHECK-}" != skip ]; then
  public=$(sed -n 's/^PROXIMITY_PUBLIC_URL=//p' "$settings" | tail -n 1)
  if [ -n "${PROXIMITY_PUBLIC_URL:-$public}" ]; then
    status=0
    SETTINGS_FILE=$settings deploy/server/check-proximity.sh || status=$?
    if [ "$status" -eq 2 ]; then
      echo "Update the proximity service first, as \"Update\" in deploy/shared-server/README.md of the proximity repository says." >&2
      echo "To start anyway, with voice and chat broken until then, run this command again with PROXIMITY_CHECK=skip." >&2
      exit 5
    fi
  fi
fi
exec docker compose -p "$project" --env-file "$settings" \
  -f docker-compose.yml -f deploy/coturn/compose.production.yml -f deploy/server/compose.server.yml \
  ${EXTRA_FILE:+-f "$EXTRA_FILE"} "$@"
