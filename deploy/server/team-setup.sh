#!/bin/sh
# Turns on the team features of the server and makes one person an Owner (ADR-0169, ADR-0172).
#   deploy/server/team-setup.sh <user name>
# Run it once after the update that brings it, and again after you change the SMTP settings in deploy/server/.env.
# It runs again safely: it adds only what the realm lacks.
set -eu
umask 077
cd "$(dirname "$0")/../.."

fail() { echo "$1" >&2; exit 2; }
[ $# -eq 1 ] || fail "Usage: deploy/server/team-setup.sh <user name>"
user=$1
printf '%s' "$user" | grep -Eqx '[a-z0-9][a-z0-9._-]{0,63}' || fail "Not a user name in lower case: $user"

settings=${SETTINGS_FILE:-deploy/server/.env}
[ -f "$settings" ] || fail "No settings found. Run deploy/server/setup.sh first."
value() { sed -n "s/^$1=//p" "$settings" | tail -n 1; }

host=$(value SMTP_HOST)
port=$(value SMTP_PORT)
port=${port:-587}
from=$(value SMTP_FROM)
smtp_user=$(value SMTP_USER)
starttls=$(value SMTP_STARTTLS)
starttls=${starttls:-true}
password=$(value SMTP_PASSWORD)
case $host in *[!A-Za-z0-9.-]*) fail "SMTP_HOST holds a character that does not belong in a host name." ;; esac
case $port in '' | *[!0-9]*) fail "SMTP_PORT is not a number: $port" ;; esac
case $starttls in true | false) ;; *) fail "SMTP_STARTTLS is neither true nor false: $starttls" ;; esac
case $from$smtp_user in *[!A-Za-z0-9._%+@-]*) fail "SMTP_FROM or SMTP_USER holds a character that does not belong in an address." ;; esac
if [ -n "$host" ] && [ -z "$from" ]; then fail "Set SMTP_FROM to the address that sends the mail."; fi

# A server set up before the team features has no secret yet. Keycloak and the sync server read the same one.
if [ -z "$(value TEAM_CLIENT_SECRET)" ]; then
  kept=$(grep -v '^TEAM_CLIENT_SECRET=' "$settings" || true)
  printf '%s\nTEAM_CLIENT_SECRET=%s\n' "$kept" "$(openssl rand -hex 24)" > "$settings"
  echo "Added TEAM_CLIENT_SECRET to $settings. Copy the file to your password manager again."
fi
secret=$(value TEAM_CLIENT_SECRET)
# The username policy and the optional names of ADR-0234, on one line so the container reads it as one.
profile_file="$(dirname "$0")/user-profile.json"
[ -f "$profile_file" ] || fail "No user profile at $profile_file."
profile=$(tr -d '\n' < "$profile_file")

# The container reads both secrets and the profile from its input, so no process list shows them.
printf '%s\n%s\n%s\n' "$secret" "$password" "$profile" | "$(dirname "$0")/compose.sh" exec -T identity bash -c '
  set -eu
  IFS= read -r secret
  IFS= read -r password || true
  IFS= read -r profile || true
  config=$(mktemp)
  trap "rm -f $config" EXIT
  kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$config"; }
  export KC_CLI_PASSWORD="$KC_BOOTSTRAP_ADMIN_PASSWORD"
  kcadm config credentials --server http://localhost:8080 --realm master --user admin >/dev/null 2>&1
  realm=eventstorming
  for role in team-owner team-admin board-guest account-setup; do
    if ! kcadm get "roles/$role" -r $realm >/dev/null 2>&1; then
      kcadm create roles -r $realm -s "name=$role"
      echo "Added the role $role."
    fi
  done
  id=$(kcadm get clients -r $realm -q clientId=sync-server-team --fields id --format csv --noquotes)
  if [ -z "$id" ]; then
    id=$(kcadm create clients -r $realm -i -s clientId=sync-server-team -s "name=EventStorming team API" \
      -s publicClient=false -s standardFlowEnabled=false -s implicitFlowEnabled=false \
      -s directAccessGrantsEnabled=false -s serviceAccountsEnabled=true)
    echo "Added the client sync-server-team."
  fi
  printf "{\"secret\":\"%s\"}" "$secret" | kcadm update "clients/$id" -r $realm -f -
  kcadm add-roles -r $realm --uusername service-account-sync-server-team --cclientid realm-management \
    --rolename manage-users --rolename view-users --rolename query-users --rolename view-realm
  echo "The team client holds the secret from the settings."
  if [ -n "$2" ]; then
    auth=false
    [ -z "$5" ] || auth=true
    # A JSON string holds a backslash or a quote only with a backslash in front.
    escaped=${password//\\/\\\\}
    escaped=${escaped//\"/\\\"}
    printf "{\"smtpServer\":{\"host\":\"%s\",\"port\":\"%s\",\"from\":\"%s\",\"fromDisplayName\":\"EventStorming\",\"auth\":\"%s\",\"user\":\"%s\",\"password\":\"%s\",\"starttls\":\"%s\",\"ssl\":\"false\"}}" \
      "$2" "$3" "$4" "$auth" "$5" "$escaped" "$6" | kcadm update "realms/$realm" -f -
    echo "Keycloak sends mail through $2."
  else
    echo "SMTP_HOST is empty, so Keycloak sends no mail yet."
  fi
  # The EventStorming theme words the emails as an invitation (ADR-0173) and styles the sign-in pages (ADR-0180).
  kcadm update "realms/$realm" -s emailTheme=eventstorming -s loginTheme=eventstorming
  # People pick their username on the set-up page and may change it later, within one policy (ADR-0233, ADR-0234).
  kcadm update "realms/$realm" -s editUsernameAllowed=true
  printf "%s" "$profile" | kcadm update users/profile -r $realm -f -
  echo "Usernames follow the policy of user-profile.json, and people may change their own."
  kcadm add-roles -r $realm --uusername "$1" --rolename team-owner
  echo "$1 is an Owner."
' team-setup "$user" "$host" "$port" "$from" "$smtp_user" "$starttls"

# The sync server reads the secret when it starts.
"$(dirname "$0")/compose.sh" up -d --wait sync-server
echo "Done. $user can open the Team page from the user menu."
