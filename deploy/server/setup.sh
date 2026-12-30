#!/bin/sh
# Writes the settings of the server with new random secrets (ADR-0165).
#   deploy/server/setup.sh <domain> <email for certificate notices> <public IPv4 address>
set -eu
umask 077
cd "$(dirname "$0")/../.."

if [ $# -ne 3 ]; then
  echo "Usage: deploy/server/setup.sh <domain> <email> <public IPv4 address>" >&2
  exit 2
fi
domain=$1 email=$2 address=$3
fail() { echo "$1" >&2; exit 2; }
# `grep` checks each line alone, so refuse every other character first, also a line break.
case $domain$email$address in *[!A-Za-z0-9._%+@-]*) fail "A value holds a character that does not belong there." ;; esac
printf '%s' "$domain" | grep -Eqx '([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}' || fail "Not a domain name in lower case: $domain"
printf '%s' "$email" | grep -Eqx '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' || fail "Not an email address: $email"
printf '%s' "$address" | grep -Eqx '([0-9]{1,3}\.){3}[0-9]{1,3}' || fail "Not an IPv4 address: $address"

settings=${SETTINGS_FILE:-deploy/server/.env}
data=${DATA_DIR:-$PWD/deploy/server/data}
if [ -e "$settings" ]; then
  fail "$settings exists. Its passwords match the databases, so this script never replaces it."
fi
port=${HTTPS_PORT:+:$HTTPS_PORT}
mkdir -p "$data/backups" "$data/turn-tls" "$data/offsite"
# coturn runs as another user and needs to enter this folder. The key inside stays private to it.
chmod 755 "$data" "$data/turn-tls"
secret() { openssl rand -hex 24; }

cat > "$settings" <<EOF
# Written by deploy/server/setup.sh. Keep a copy in a password manager, and never commit it.
DOMAIN=$domain
ACME_EMAIL=$email
HTTPS_PORT=${HTTPS_PORT:-443}
ALLOWED_ORIGINS=https://$domain$port
VITE_SYNC_URL=wss://sync.$domain$port
IDENTITY_ORIGIN=https://auth.$domain$port
OIDC_ISSUER=https://auth.$domain$port/realms/eventstorming
TURN_EXTERNAL_IP=$address
TURN_REALM=turn.$domain
TURN_TLS_DIR=$data/turn-tls
BACKUP_DIR=$data/backups
OFFSITE_DIR=$data/offsite
POSTGRES_PASSWORD=$(secret)
IDENTITY_DB_PASSWORD=$(secret)
KEYCLOAK_ADMIN_PASSWORD=$(secret)
TURN_SECRET=$(secret)
# The team API manages people in Keycloak (ADR-0169). Keycloak reads the same secret on its first start.
TEAM_CLIENT_SECRET=$(secret)
# The mail server that sends the set-up email of a new person (ADR-0172). team-setup.sh hands them to Keycloak.
# Empty SMTP_PORT means 587, and empty SMTP_STARTTLS means true.
SMTP_HOST=
SMTP_PORT=
SMTP_FROM=
SMTP_USER=
SMTP_PASSWORD=
SMTP_STARTTLS=
# Copies in Azure Storage, as deploy/azure-backup/README.md describes. Empty values turn them off.
OFFSITE_ACCOUNT=
OFFSITE_CONTAINER=
OFFSITE_TENANT=
OFFSITE_CLIENT=
OFFSITE_RECIPIENT=
# The address that an outside monitor expects a call on. Empty turns the calls off.
HEARTBEAT_URL=
# The proximity service for voice and chat (ADR-0213). Keycloak reads the backend's secret on its first start.
# Voice and chat stay off until you set PROXIMITY_PUBLIC_URL=https://chat.$domain$port, as the guide says.
PROXIMITY_PUBLIC_URL=
PROXIMITY_CLIENT_SECRET=$(secret)
VITE_CONNECT_ORIGINS=https://chat.$domain$port,wss://chat.$domain$port,https://media.$domain$port,wss://media.$domain$port
EOF
echo "Wrote $settings"
