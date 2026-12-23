#!/usr/bin/env bash
# Creates your own user on a new Ubuntu server that has only a root password, signs it in with a new SSH key,
# and turns off SSH passwords. See "Start from a root password" in deploy/server/README.md.
# Run it on your own computer, not on the server:
#   deploy/server/first-user.sh <user name> <server IPv4 address>
# It asks for the password of the new user, then for the passphrase of the new key.
set -euo pipefail

fail() { echo "$1" >&2; exit 2; }
[ $# -eq 2 ] || fail "Usage: $0 <user name> <server IPv4 address>"
user=$1
host=$2
port=${SSH_PORT:-22}
[[ $user =~ ^[a-z][a-z0-9_-]{0,31}$ ]] || fail "Use a user name in lower case, such as alex."
[ "$user" != root ] || fail "Choose a user name other than root."
[[ $host =~ ^[A-Za-z0-9.-]+$ ]] || fail "Not a server address: $host"
key=${KEY_FILE:-$HOME/.ssh/event-storming_ed25519}
[ ! -e "$key" ] || fail "$key exists already. Move it away, or set KEY_FILE to another path."

read -rsp "Password for $user on the server (sudo asks for it): " password; echo
read -rsp "The same password again: " again; echo
[ "$password" = "$again" ] || fail "The passwords differ."
[ ${#password} -ge 12 ] || fail "Use a password of 12 characters or more."

mkdir -p "$(dirname "$key")"
chmod 700 "$(dirname "$key")"
echo "Choose the passphrase of the new key. You type it each time you sign in."
ssh-keygen -q -t ed25519 -a 100 -C "$user@$host" -f "$key"
if ssh-keygen -y -P "" -f "$key" >/dev/null 2>&1; then
  rm -f "$key" "$key.pub"
  fail "The key needs a passphrase. Run the script again."
fi

options=(-p "$port" -o StrictHostKeyChecking=accept-new)

# Runs as root on the server. It reads the password and the public key from its input.
create='set -eu
user=$1
IFS= read -r password
IFS= read -r key
if id "$user" >/dev/null 2>&1; then echo "$user exists already on the server." >&2; exit 3; fi
adduser --disabled-password --gecos "" "$user" >/dev/null
printf "%s:%s\n" "$user" "$password" | chpasswd
usermod -aG sudo "$user"
home=$(getent passwd "$user" | cut -d : -f 6)
install -d -m 700 -o "$user" -g "$user" "$home/.ssh"
printf "%s\n" "$key" > "$home/.ssh/authorized_keys"
chown "$user:$user" "$home/.ssh/authorized_keys"
chmod 600 "$home/.ssh/authorized_keys"
echo "Created $user."'

echo "Sign in as root with the password from your hosting company."
printf '%s\n%s\n' "$password" "$(cat "$key.pub")" |
  ssh "${options[@]}" "root@$host" "bash -c $(printf %q "$create") create $user"
unset password again

# Runs with sudo as the new user. The same file name as deploy/server/prepare.sh, which later adds PermitRootLogin no.
harden='set -eu
printf "PasswordAuthentication no\nKbdInteractiveAuthentication no\n" > /etc/ssh/sshd_config.d/00-event-storming.conf
mkdir -p /run/sshd
sshd -t
if ! sshd -T | grep -qx "passwordauthentication no"; then
  rm /etc/ssh/sshd_config.d/00-event-storming.conf
  echo "Another file in /etc/ssh/sshd_config.d still allows passwords. Nothing changed." >&2
  exit 4
fi
systemctl try-reload-or-restart ssh
echo "SSH now refuses passwords."'

echo "Sign in as $user with the new key. Enter its passphrase, then the password of $user for sudo."
ssh "${options[@]}" -i "$key" -o IdentitiesOnly=yes -t "$user@$host" "sudo sh -c $(printf %q "$harden")"

# Asks the server which ways in remain, without a key and without a prompt.
answer=$(ssh "${options[@]}" -o PubkeyAuthentication=no -o BatchMode=yes "$user@$host" true 2>&1 || true)
case $answer in
  *"Permission denied (publickey)."*) echo "Checked: the server accepts only a key." ;;
  *) fail "The server still offers another way in: $answer" ;;
esac

echo
echo "Done. Sign in with: ssh -i $key $user@$host"
