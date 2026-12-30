#!/bin/sh
# Links a running realm to the proximity service for voice and chat (ADR-0213).
#   deploy/server/proximity-setup.sh
# The realm file covers a new server, and this script covers a server whose realm exists already.
# It adds the audience mapper to canvas-web, and the backend's client event-storming-backend when the realm lacks it.
# It runs again safely. A client that exists keeps its secret, and the script checks the settings against it.
set -eu
umask 077
cd "$(dirname "$0")/../.."

fail() { echo "$1" >&2; exit 2; }
[ $# -eq 0 ] || fail "Usage: deploy/server/proximity-setup.sh"

settings=${SETTINGS_FILE:-deploy/server/.env}
[ -f "$settings" ] || fail "No settings found. Run deploy/server/setup.sh first."
value() { sed -n "s/^$1=//p" "$settings" | tail -n 1; }
# Writes the secret into the settings, in place of any older line.
keep_secret() {
  kept=$(grep -v '^PROXIMITY_CLIENT_SECRET=' "$settings" || true)
  printf '%s\nPROXIMITY_CLIENT_SECRET=%s\n' "$kept" "$1" > "$settings"
  echo "Wrote PROXIMITY_CLIENT_SECRET to $settings. Copy the file to your password manager again."
}

secret=$(value PROXIMITY_CLIENT_SECRET)
# Keycloak takes this one only if it has to create the client.
fresh=${secret:-$(openssl rand -hex 24)}

# The container reads both secrets from its input, so no process list shows them. It reports on its last line.
# The Keycloak image may have no grep, so the checks use the pattern matching of bash.
result=$(printf '%s\n%s\n' "$secret" "$fresh" | "$(dirname "$0")/compose.sh" exec -T identity bash -c '
  set -eu
  IFS= read -r secret || true
  IFS= read -r fresh
  config=$(mktemp)
  trap "rm -f $config" EXIT
  kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$config"; }
  export KC_CLI_PASSWORD="$KC_BOOTSTRAP_ADMIN_PASSWORD"
  kcadm config credentials --server http://localhost:8080 --realm master --user admin >/dev/null 2>&1
  realm=eventstorming
  mapper="proximity-chat audience"
  newline="
"
  # Adds the mapper that puts the audience proximity-chat in the access tokens of a client.
  add_mapper() {
    names=$(kcadm get "clients/$1/protocol-mappers/models" -r $realm --fields name --format csv --noquotes)
    case "$newline$names$newline" in
      *"$newline$mapper$newline"*) ;;
      *)
        printf "{\"name\":\"%s\",\"protocol\":\"openid-connect\",\"protocolMapper\":\"oidc-audience-mapper\",\"config\":{\"included.custom.audience\":\"proximity-chat\",\"access.token.claim\":\"true\",\"id.token.claim\":\"false\",\"introspection.token.claim\":\"true\"}}" \
          "$mapper" | kcadm create "clients/$1/protocol-mappers/models" -r $realm -f - >/dev/null 2>&1
        echo "Added the proximity-chat audience to $2." >&2
        ;;
    esac
  }
  page=$(kcadm get clients -r $realm -q clientId=canvas-web --fields id --format csv --noquotes)
  [ -n "$page" ] || { echo "The realm has no client canvas-web." >&2; exit 2; }
  add_mapper "$page" canvas-web
  made=no
  id=$(kcadm get clients -r $realm -q clientId=event-storming-backend --fields id --format csv --noquotes)
  if [ -z "$id" ]; then
    # One call makes the client with its secret and its mapper, so no failure leaves half a client.
    printf "{\"clientId\":\"event-storming-backend\",\"name\":\"Sync server proximity tickets\",\"publicClient\":false,\"secret\":\"%s\",\"serviceAccountsEnabled\":true,\"standardFlowEnabled\":false,\"implicitFlowEnabled\":false,\"directAccessGrantsEnabled\":false,\"fullScopeAllowed\":false,\"protocolMappers\":[{\"name\":\"%s\",\"protocol\":\"openid-connect\",\"protocolMapper\":\"oidc-audience-mapper\",\"config\":{\"included.custom.audience\":\"proximity-chat\",\"access.token.claim\":\"true\",\"id.token.claim\":\"false\",\"introspection.token.claim\":\"true\"}}]}" \
      "$fresh" "$mapper" | kcadm create clients -r $realm -f - >/dev/null 2>&1
    id=$(kcadm get clients -r $realm -q clientId=event-storming-backend --fields id --format csv --noquotes)
    [ -n "$id" ] || { echo "Keycloak did not make the client event-storming-backend." >&2; exit 2; }
    made=yes
    echo "Added the client event-storming-backend." >&2
  fi
  # Each run makes sure of the rest, so a run that stopped halfway finishes on the next one.
  # A client that exists keeps its secret. The setup of the proximity repository may have made it.
  # The backend hands its token to another program on each call, so the token carries no role of the realm.
  kcadm update "clients/$id" -r $realm -s fullScopeAllowed=false
  add_mapper "$id" event-storming-backend
  # Keycloak gives a new service account the default roles of the realm. The realm file gives it none.
  kcadm remove-roles -r $realm --uusername service-account-event-storming-backend --rolename default-roles-$realm
  current=$(kcadm get "clients/$id/client-secret" -r $realm --fields value --format csv --noquotes)
  if [ "$made" = yes ]; then
    echo created
  elif [ -z "$secret" ]; then
    echo "adopt $current"
  elif [ "$secret" = "$current" ]; then
    echo kept
  else
    echo differs
  fi
' proximity-setup | tail -n 1)

case $result in
  created)
    [ -n "$secret" ] || keep_secret "$fresh"
    echo "Added the client event-storming-backend, with the secret from the settings."
    ;;
  kept)
    echo "The client event-storming-backend exists, and its secret matches the settings."
    ;;
  "adopt "?*)
    keep_secret "${result#adopt }"
    echo "The client event-storming-backend exists, so the settings now hold its secret."
    ;;
  differs)
    echo "The client event-storming-backend holds a different secret from PROXIMITY_CLIENT_SECRET in $settings." >&2
    echo "To keep the secret in Keycloak, empty PROXIMITY_CLIENT_SECRET in $settings and run this script again." >&2
    echo "To keep the one in the settings, set it as the client secret in the Keycloak admin console instead." >&2
    exit 3
    ;;
  *)
    fail "Keycloak gave no result. Read the lines above."
    ;;
esac

if [ -n "$(value PROXIMITY_PUBLIC_URL)" ]; then
  # The sync server reads the secret when it starts.
  "$(dirname "$0")/compose.sh" up -d --wait sync-server
  echo "Done. Voice and chat use the proximity service."
else
  echo "Done. Set PROXIMITY_PUBLIC_URL once the proximity service runs, as deploy/server/README.md says."
fi
