#!/bin/sh
# Lightsail runs this script as root on the first start only (ADR-0166).
set -eu
export DEBIAN_FRONTEND=noninteractive
apt-get update
# Ubuntu signs these packages and updates them on its own.
apt-get install -y docker.io docker-compose-v2 git unattended-upgrades
systemctl enable --now docker
usermod -aG docker ubuntu

# The first build needs more memory than the app does.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
touch /var/lib/event-storming-ready
