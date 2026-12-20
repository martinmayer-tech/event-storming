# Run the app on one Linux server

These files put the whole app on one server that people can reach from anywhere (ADR-0165). They include:

- a TLS proxy that gets and renews its own certificates
- a Keycloak with no public admin pages
- daily backups of both databases
- the coturn relay for voice

## Before you start

You need:

- A Linux server with a public IPv4 address, 2 CPUs, and at least 4 GB of memory. AWS Lightsail and Azure both offer one in London.
- A domain that you control.
- [Docker Engine](https://docs.docker.com/engine/install/) with Compose 2.24 or later, and Git, on the server.

## Set up the server

On AWS, [the Terraform files](../aws/README.md) do steps 1 to 3 and install Docker.

1. Give the server a static IP address, so a restart keeps it.
2. Add four DNS `A` records that point at that address: `canvas`, `sync`, `id`, and `turn`. Add no `AAAA` records.
3. Open these ports in the firewall of your cloud provider. Docker bypasses `ufw`, so a rule there does not protect a port.

   | Port | Protocol | Use |
   |------|----------|-----|
   | 22 | TCP | SSH, from your own address only |
   | 80 | TCP | Certificate checks, and the redirect to HTTPS |
   | 443 | TCP and UDP | The page, the sync server, and sign-in |
   | 3478 | TCP and UDP | Voice relay |
   | 5349 | TCP | Voice relay over TLS |
   | 49160 to 49200 | UDP | Relayed audio |

4. Clone this repository on the server, and open its folder.
5. Write the settings. Use your own domain, an email address for certificate notices, and the address of the server.

   ```sh
   deploy/server/setup.sh example.com ops@example.com 203.0.113.10
   ```

6. Copy `deploy/server/.env` to your password manager. It holds every password of the server, and a restore on a new server needs it.
7. When all four names resolve to the server, start the app. The first build takes several minutes.

   ```sh
   deploy/server/compose.sh up -d --build --wait
   ```

8. Open `https://canvas.example.com` with your own domain. The sign-in page shows.

If a name has no certificate, read `deploy/server/compose.sh logs proxy`. A wrong DNS record or a closed port 80 is the usual cause.

## Add people

Nobody can register alone. Add each person yourself:

```sh
deploy/server/add-user.sh p1 p1@example.com Participant One
```

The script prints a password for the first sign-in. Send it to the person over a private channel. Keycloak then asks them for a new password of at least 12 characters.

Check that the email address belongs to the person. An invite to that address opens a canvas.

To remove a person, replace `p1` in this command:

```sh
deploy/server/remove-user.sh p1
```

## Back up and restore

The server saves both databases to `deploy/server/data/backups` once a day and keeps 14 days. To change that, set `BACKUP_KEEP_DAYS` in `deploy/server/.env`.

- **Copy the backups to another machine.** A lost disk takes the local copies with it.
- To save now, run `deploy/server/compose.sh exec backup sh /backup.sh now`. It prints the name of the backup.
- To restore, run `deploy/server/restore.sh <name>`. It replaces everything saved since that backup.
- A browser that still holds a canvas sends its copy back when it connects. Close open canvases before a restore.

## Update the app

1. Save a backup.
2. Run `git pull`.
3. Run `deploy/server/compose.sh up -d --build --wait`.

The files pin the proxy and coturn. Watch their releases for security fixes, and keep the system packages of the server current.

## Check the deployment

- [ ] `https://canvas.example.com` shows the sign-in page with a valid certificate.
- [ ] `https://id.example.com/admin/` answers 404.
- [ ] Two people on different networks see each other's stickies.
- [ ] The same two people hear each other in voice, with one of them on a mobile network.
- [ ] `deploy/server/data/backups` holds two files for today.
- [ ] A copy of `deploy/server/.env` is in your password manager.

`pnpm rehearse` runs these same files on one machine. It covers no public DNS, firewall, or public certificate.
