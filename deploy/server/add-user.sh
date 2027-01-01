#!/bin/sh
# Adds one person to the sign-in service and prints a password for the first sign-in (ADR-0165).
#   deploy/server/add-user.sh <user name> <email> <first name> <last name>
# Check that the email address belongs to the person, because an invite to it opens a canvas.
set -eu
if [ $# -ne 4 ]; then
  echo "Usage: deploy/server/add-user.sh <user name> <email> <first name> <last name>" >&2
  exit 2
fi
# The username policy of the realm (ADR-0234). Keycloak refuses any other name too.
if ! printf '%s' "$1" | grep -Eqx '[a-z0-9][a-z0-9._-]{2,63}' || [ "${1#service-account-}" != "$1" ]; then
  echo "Not a username: use 3 to 64 of a-z, 0-9, dot, underscore, and hyphen, starting with a letter or a digit." >&2
  exit 2
fi
password=$(openssl rand -hex 10)
# The container reads the passwords from its input or its own environment, so no process list shows them.
printf '%s\n' "$password" | "$(dirname "$0")/compose.sh" exec -T identity bash -c '
  set -eu
  read -r password
  config=$(mktemp)
  trap "rm -f $config" EXIT
  kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$config"; }
  export KC_CLI_PASSWORD="$KC_BOOTSTRAP_ADMIN_PASSWORD"
  kcadm config credentials --server http://localhost:8080 --realm master --user admin >/dev/null 2>&1
  id=$(kcadm create users -r eventstorming -i -s "username=$1" -s "email=$2" -s "firstName=$3" -s "lastName=$4" -s emailVerified=true -s enabled=true)
  printf "{\"type\":\"password\",\"temporary\":true,\"value\":\"%s\"}" "$password" |
    kcadm update "users/$id/reset-password" -r eventstorming -n -f -
' add-user "$@"
echo "Password of $1 for the first sign-in: $password"
