#!/bin/sh
# Copies the newest certificate of TURN_HOST from the proxy to /tls, and repeats after each renewal (ADR-0165).
set -eu
umask 077
while :; do
  cert=$(ls -t /data/caddy/certificates/*/"$TURN_HOST"/"$TURN_HOST".crt 2>/dev/null | head -n 1)
  key="${cert%.crt}.key"
  if [ -n "$cert" ] && [ -s "$key" ] && ! { cmp -s "$cert" /tls/cert.pem && cmp -s "$key" /tls/key.pem; }; then
    cp "$key" /tls/key.pem.new
    cp "$cert" /tls/cert.pem.new
    # coturn runs as this user, and nobody else may read the key.
    chown 65534:65534 /tls/key.pem.new /tls/cert.pem.new
    mv /tls/key.pem.new /tls/key.pem
    mv /tls/cert.pem.new /tls/cert.pem
    echo "copied the certificate of $TURN_HOST"
  fi
  if [ -s /tls/cert.pem ]; then sleep 60; else sleep 3; fi
done
