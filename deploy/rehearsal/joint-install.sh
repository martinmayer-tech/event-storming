#!/usr/bin/env bash
# Installs the server of deploy/server and the proximity service together, as both guides say (0000218, ADR-0217).
#   deploy/rehearsal/joint-install.sh <domain> <public IPv4 address> <folder for the proximity service>
# Each step names its step in "Turn on voice and chat" of deploy/server/README.md, or in "Install" of
# deploy/shared-server/README.md of the proximity repository at the pin. `pnpm rehearse:joint` runs it.
# The pin is the oldest service that the app supports (ADR-0220). PROXIMITY_COMMIT installs another release, such as
# the newest of the range, and CI runs both (ADR-0221).
# The settings come from the environment, as in the rehearsal: SETTINGS_FILE, DATA_DIR, EXTRA_FILE, and HTTPS_PORT.
# PROXIMITY_IMAGE names an image of the service at that commit, such as the one in the CI cache. The service starts
# from it and builds nothing, because a build pulls a base image that public.ecr.aws limits (ADR-0213).
set -euo pipefail
cd "$(dirname "$0")/../.."
app=$PWD

fail() { echo "$1" >&2; exit 1; }
step() { printf '\n== %s\n' "$1" >&2; }
[ $# -eq 3 ] || fail "Usage: deploy/rehearsal/joint-install.sh <domain> <public IPv4 address> <folder for the proximity service>"
domain=$1 address=$2 folder=$3
settings=${SETTINGS_FILE:?set SETTINGS_FILE to a new settings file}
port=${HTTPS_PORT:+:$HTTPS_PORT}
[ "$port" != ":443" ] || port=
linux=false
[ "$(uname -s)" != Linux ] || linux=true

# The image of the service. A run with none builds it here, as the CI cache does.
image=${PROXIMITY_IMAGE:-$(docker compose config --images | grep -- '-proximity-server$')}
# PROXIMITY_COMMIT names another release of the service, such as the newest of the range (ADR-0221).
pin=${PROXIMITY_COMMIT:-$(grep -o 'proximity-chat-whiteboard.git#[0-9a-f]*' docker-compose.yml | cut -d '#' -f 2)}
if ! docker image inspect "$image" >/dev/null 2>&1; then
  step "Build the proximity image from $pin"
  PROXIMITY_CONTEXT=https://github.com/martinmayer-tech/proximity-chat-whiteboard.git#$pin docker compose build proximity-server
fi

step "A new server: setup.sh writes the settings"
deploy/server/setup.sh "$domain" ops@example.com "$address"

step "Step 2: Docker Compose 2.24 or later, a free subnet, free ports, and 1 GB of memory"
version=$(docker compose version --short)
printf '%s\n2.24.0\n' "${version#v}" | sort -C -V -r || fail "Docker Compose $version is older than 2.24."
if [ "$linux" = true ]; then
  routes=$(ip -4 route show match 172.30.90.250)
  [ "$(echo "$routes" | grep -vc '^default ')" -eq 0 ] || fail "Another route covers 172.30.90.250: $routes"
  [ -z "$(ss -Hlntu | grep -E ':788[12] ' || true)" ] || fail "Something listens on 7881 or 7882."
  available=$(free -b | awk '/^Mem:/ { print $7 }')
  [ "$available" -ge 1000000000 ] || fail "Only $available bytes of memory are available."
fi

step "Step 3: the page allows both hosts, and PROXIMITY_PUBLIC_URL stays empty"
origins="https://chat.$domain$port,wss://chat.$domain$port,https://media.$domain$port,wss://media.$domain$port"
# setup.sh writes the line with the four addresses, so the guide skips the step.
if ! grep -q "^VITE_CONNECT_ORIGINS=$origins\$" "$settings"; then
  echo "VITE_CONNECT_ORIGINS=$origins" >> "$settings"
fi
sed -i 's#^PROXIMITY_PUBLIC_URL=.*#PROXIMITY_PUBLIC_URL=#' "$settings"

step "Step 4: the running version"
# A new server holds no data yet, and its backup container starts in step 5. So this step writes down the version only.
git rev-parse HEAD

step "Step 5: build, then start on the fixed subnet"
deploy/server/compose.sh build
deploy/server/compose.sh down
deploy/server/compose.sh up -d --wait
subnet=$(docker network inspect -f '{{(index .IPAM.Config 0).Subnet}}' event-storming-server_default)
[ "$subnet" = 172.30.90.0/24 ] || fail "The network of the app uses $subnet."

step "Step 6: the backend's client in the realm"
deploy/server/proximity-setup.sh

step "Step 7: the proximity repository at $pin"
git clone --quiet https://github.com/martinmayer-tech/proximity-chat-whiteboard.git "$folder"
git -C "$folder" checkout --quiet --detach "$pin"
cd "$folder"

step "Proximity step 3: the settings file"
install -m 600 deploy/shared-server/.env.example deploy/shared-server/.env

step "Proximity step 4: a new audio secret"
sed -i '/^LIVEKIT_API_SECRET=/d' deploy/shared-server/.env
printf '\nLIVEKIT_API_SECRET=%s\n' "$(openssl rand -hex 32)" >> deploy/shared-server/.env

step "Proximity step 5: the other empty values"
sed -i \
  -e "s#^SHARED_ENV_FILE=.*#SHARED_ENV_FILE=$settings#" \
  -e "s#^PUBLIC_IP=.*#PUBLIC_IP=$address#" \
  -e "s#^TURN_HOST=.*#TURN_HOST=turn.$domain#" \
  -e "s#^OIDC_JWKS_URL=.*#OIDC_JWKS_URL=http://identity:8080/realms/eventstorming/protocol/openid-connect/certs#" \
  deploy/shared-server/.env
# The optional line, because the media host answers on another port than 443 here.
if [ -n "$port" ]; then
  sed -i "s|^# LIVEKIT_PUBLIC_URL=.*|LIVEKIT_PUBLIC_URL=wss://media.$domain$port|" deploy/shared-server/.env
fi

step "Proximity steps 6 and 7: the list of apps"
install -m 644 deploy/shared-server/apps.example.json deploy/shared-server/apps.json
sed -i "s#\"https://example.com\"#\"https://$domain$port\"#" deploy/shared-server/apps.json

step "Proximity step 8: the settings must print nothing"
said=$(deploy/shared-server/compose.sh config -q 2>&1)
[ -z "$said" ] || fail "compose.sh config -q printed: $said"

step "Proximity step 10: the realm must need nothing"
checked=$(deploy/shared-server/setup-keycloak.sh --check --realm eventstorming --page canvas-web --backend event-storming-backend)
echo "$checked"
case $checked in *"Nothing to change"*) ;; *) fail "The Keycloak check found something missing." ;; esac

step "Proximity step 11: start the service, from the image of $pin"
target=$(deploy/shared-server/compose.sh config --images | grep -- '-proximity-server$')
docker tag "$image" "$target"
deploy/shared-server/compose.sh up -d --wait

step "Step 8: the address turns voice and chat on"
cd "$app"
sed -i "s#^PROXIMITY_PUBLIC_URL=.*#PROXIMITY_PUBLIC_URL=https://chat.$domain$port#" "$settings"
grep -q '^PROXIMITY_PUBLIC_URL=https' "$settings" || echo "PROXIMITY_PUBLIC_URL=https://chat.$domain$port" >> "$settings"
deploy/server/compose.sh up -d --wait sync-server offsite

# CI runs this at the pin, the oldest service of the range, and at the newest release of its major version (ADR-0221).
step "Step 9: the service's contract fits the vendored SDK"
deploy/server/check-proximity.sh
echo "Installed both projects." >&2
