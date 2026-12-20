#!/bin/sh
# Makes a new Ubuntu server safe and ready for the app (ADR-0168). Run it once, as the person who signs in:
#   sudo deploy/server/prepare.sh                     SSH from anywhere, with a key only
#   sudo deploy/server/prepare.sh 198.51.100.7/32     SSH from one address or range only
set -eu
fail() { echo "$1" >&2; exit 2; }
[ $# -le 1 ] || fail "Usage: sudo deploy/server/prepare.sh [<IPv4 range that may use SSH>]"
range=${1:-any}
if [ "$range" != any ]; then
  case $range in *[!0-9./]*) fail "Not an IPv4 range: $range" ;; esac
  printf '%s' "$range" | grep -Eqx '([0-9]{1,3}\.){3}[0-9]{1,3}/(2[4-9]|3[0-2])' || fail "Give a range of /24 or smaller, such as 198.51.100.7/32"
fi
[ "$(id -u)" = 0 ] || fail "Run this script with sudo."
person=${SUDO_USER:-}
[ -n "$person" ] && [ "$person" != root ] || fail "Sign in as your own user and run this script with sudo. Root loses its SSH access."
# Without a key, the next step would lock you out.
grep -Eqs '^[^#]*(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp[0-9]+|sk-[a-z0-9@.-]+) ' "$(getent passwd "$person" | cut -d : -f 6)/.ssh/authorized_keys" ||
  fail "$person has no SSH key here yet. From your own computer, run: ssh-copy-id $person@<address of this server>"

export DEBIAN_FRONTEND=noninteractive
apt-get update
# Ubuntu signs these packages and updates them on its own.
apt-get install -y docker.io docker-compose-v2 git unattended-upgrades ufw

# The first file wins in sshd, so this one comes before the file of the hosting company.
cat >/etc/ssh/sshd_config.d/00-event-storming.conf <<EOF
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
EOF
mkdir -p /run/sshd
sshd -t
sshd -T | grep -qx 'passwordauthentication no' || fail "sshd still takes passwords. Look for another file in /etc/ssh/sshd_config.d."
systemctl try-reload-or-restart ssh

# Docker opens the ports of the app past this firewall. Every other port closes, except SSH.
ufw --force reset >/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw limit proto tcp from "$range" to any port 22
ufw --force enable

systemctl enable docker
# Docker writes its own rules again after the firewall has changed.
systemctl restart docker
usermod -aG docker "$person"

# The first build needs more memory than the app does.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >>/etc/fstab
fi
echo "Ready. Keep this window open, and check in a second one that you can still sign in."
