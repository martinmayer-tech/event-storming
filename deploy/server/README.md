# Run the app on one Linux server

These files put the whole app on one server that people can reach from anywhere (ADR-0165). They include:

- a TLS proxy that gets and renews its own certificates
- a Keycloak with no public admin pages
- daily backups of both databases, each proved by a restore drill, with encrypted copies in Azure Storage if you turn them on
- a regular call to an outside monitor, if you give it an address
- the coturn relay for voice on strict networks
- the settings for the proximity service, which carries voice and runs beside the app

## Before you start

You need:

- A Linux server with a public IPv4 address, 2 CPUs, and at least 4 GB of memory. [OVHcloud](../ovh/README.md) and [AWS](../aws/README.md) both offer one in the UK.
- A domain that you control.
- [Docker Engine](https://docs.docker.com/engine/install/) with Compose 2.24 or later, and Git, on the server.

## Set up the server

Start with the guide to [OVHcloud](../ovh/README.md) or [AWS](../aws/README.md), and come back at the step that it names. If your server gives you only a `root` password, start with [Start from a root password](#start-from-a-root-password). On any other Ubuntu server, run `sudo deploy/server/prepare.sh` after step 4. It installs Docker, refuses SSH passwords, and closes the other ports.

1. Give the server a static IP address, so a restart keeps it.
2. Add six DNS `A` records that point at that address. One is the domain of the app, such as `example.com`. The others are `sync`, `auth`, `turn`, `chat`, and `media` below it. Add no `AAAA` records.
3. If your provider has a firewall of its own, open these ports there. Docker opens the ports of the app past `ufw`.

   | Port | Protocol | Use |
   |------|----------|-----|
   | 22 | TCP | SSH, from your own address only |
   | 80 | TCP | Certificate checks, and the redirect to HTTPS |
   | 443 | TCP and UDP | The page, the sync server, and sign-in |
   | 3478 | TCP and UDP | Voice relay |
   | 5349 | TCP | Voice relay over TLS |
   | 49160 to 49200 | UDP | Relayed audio |
   | 7881 | TCP | Audio of the proximity service |
   | 7882 | UDP | Audio of the proximity service |

4. Clone this repository on the server, and open its folder.
5. Write the settings. Use your own domain, an email address for certificate notices, and the address of the server.

   ```sh
   deploy/server/setup.sh example.com ops@example.com 203.0.113.10
   ```

6. Copy `deploy/server/.env` to your password manager. It holds every password of the server, and a restore on a new server needs it. Run this on your own computer, not the server. Then attach the file to an entry in your password manager, and delete the copy.

   ```sh
   scp -i ~/.ssh/event-storming_ed25519 alex@203.0.113.10:/srv/event-storming/deploy/server/.env ~/Desktop/event-storming.env
   ```

7. When all six names resolve to the server, start the app. The first build takes several minutes.

   ```sh
   deploy/server/compose.sh up -d --build --wait
   ```

8. Open `https://example.com` with your own domain. The sign-in page shows.
9. Add yourself with `deploy/server/add-user.sh`, as [Add people](#add-people) shows. Then make yourself an Owner, as [Turn on the team features](#turn-on-the-team-features) shows.

If a name has no certificate, read `deploy/server/compose.sh logs proxy`. A wrong DNS record or a closed port 80 is the usual cause.

## Start from a root password

Some providers, such as Contabo, give you only a `root` password. `first-user.sh` makes your own user with a new SSH key, then turns off SSH passwords. Run it on your own computer, not on the server.

1. Run the script with your user name and the address of the server.

   ```sh
   deploy/server/first-user.sh alex 203.0.113.10
   ```

   It asks for these, in order:

   - a password for the new user, which `sudo` asks for
   - a passphrase for the new key, which it saves as `~/.ssh/event-storming_ed25519`
   - the `root` password from your provider
   - the passphrase and the user password again, to prove that both work before passwords stop

2. Sign in as the new user.

   ```sh
   ssh -i ~/.ssh/event-storming_ed25519 alex@203.0.113.10
   ```

3. Clone this repository, and run `sudo deploy/server/prepare.sh` in its folder. Keep that window open, and check in a second window that you can still sign in.

   ```sh
   sudo apt-get update && sudo apt-get install -y git
   sudo mkdir /srv/event-storming
   sudo chown "$USER": /srv/event-storming
   git clone https://github.com/martinmayer-tech/event-storming.git /srv/event-storming
   cd /srv/event-storming
   ```

4. Lock the password of `root`. Your user still reaches `root` through `sudo`.

   ```sh
   sudo passwd -l root
   ```

5. Sign out and sign in again, so that Docker works without `sudo`. Then go to step 5 of [Set up the server](#set-up-the-server).

   ```sh
   exit
   ```

A web console at your provider still accepts the user password. Protect your provider account with two-factor sign-in, or turn the console off.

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

## Turn on the team features

The team page lets Owners and Admins manage people from the app (ADR-0169). Keycloak emails each new person a link to set a password, so the server needs a mail account.

1. Get SMTP settings from a mail provider. Most providers give a host, port 587 with STARTTLS, a user name, and a password.
2. Fill in the SMTP settings in `deploy/server/.env`:

   | Setting | Value |
   |---------|-------|
   | `SMTP_HOST` | The mail server, such as `smtp.example.com` |
   | `SMTP_PORT` | The port. Empty means 587. |
   | `SMTP_FROM` | The address that sends the mail |
   | `SMTP_USER` | The user name of the mail account. Empty means no sign-in. |
   | `SMTP_PASSWORD` | The password of the mail account |
   | `SMTP_STARTTLS` | `true` or `false`. Empty means `true`. |

3. Run the script with your own user name in Keycloak:

   ```sh
   deploy/server/team-setup.sh mjm
   ```

The script adds the team roles and the team client when the realm lacks them, and hands the SMTP settings to Keycloak. It then makes that person an Owner, and restarts the sync server. A server set up before this script has no `TEAM_CLIENT_SECRET`, so the script adds one to `deploy/server/.env`. Copy the file to your password manager again afterwards.

If the SMTP settings change, run the script again. It changes only what differs.

The script also tells Keycloak to word the email as an invitation (ADR-0173). A server that ran the script before 2026-12-26 sends "Update Your Account" instead. To fix that, run `git pull`, run the script again, then run `deploy/server/compose.sh up -d --wait identity`.

The script also turns on the EventStorming sign-in pages (ADR-0180). A server that ran the script before 2026-12-27 still shows the old sign-in pages. To fix that, run these commands:

```sh
git pull
deploy/server/team-setup.sh mjm
deploy/server/compose.sh restart identity
```

Open the app, choose **Team** in the user menu, and add a person. The page says whether the invitation went out.

## Turn on voice

Voice runs in the proximity service of [proximity-chat-whiteboard](https://github.com/martinmayer-tech/proximity-chat-whiteboard), as a project of its own beside this one (ADR-0213). Until you turn it on, the **Voice** panel says that voice is unavailable, and everything else works.

This repository already holds the five edits that [the Event Storming page of that guide](https://github.com/martinmayer-tech/proximity-chat-whiteboard/blob/main/deploy/shared-server/event-storming.md) lists. Skip its "Apply the edits" section.

1. Do "Before you start" of [the guide to the shared server](https://github.com/martinmayer-tech/proximity-chat-whiteboard/blob/main/deploy/shared-server/README.md#before-you-start). It covers the `chat` and `media` DNS records, the two firewall ports, the subnet, and the memory.
2. If `deploy/server/.env` has no `PROXIMITY_CLIENT_SECRET` line, an older `setup.sh` wrote it. Add the three lines with your own domain:

   ```sh
   cat >> deploy/server/.env <<'EOF'
   PROXIMITY_PUBLIC_URL=https://chat.example.com
   PROXIMITY_CLIENT_SECRET=
   VITE_CONNECT_ORIGINS=https://chat.example.com,wss://chat.example.com,https://media.example.com,wss://media.example.com
   EOF
   ```

   If the file already has a `VITE_CONNECT_ORIGINS` line, add the four addresses to that line instead.

3. Follow "Put them on the server" of the Event Storming page, steps 1 to 9. Skip its step 4, because step 2 here did it. The steps save a backup, run `git pull`, and restart the app on the fixed subnet. **This is the outage.**
4. Do "Install" of the guide to the shared server, from step 1. Skip its step 2, because step 3 here did it. The service runs from `/srv/proximity`. Check out the commit that `docker-compose.yml` of this repository pins, before step 3 of that guide.
5. Paste the value of `/srv/proximity/deploy/shared-server/event-storming.secret` into `PROXIMITY_CLIENT_SECRET` in `deploy/server/.env`. Copy the file to your password manager again.
6. Restart the sync server.

   ```sh
   deploy/server/compose.sh up -d --wait sync-server
   ```

7. Open a board in two browsers, select **Voice**, and join in both. Each lists the other under "Talking with".

If the panel still says that voice is unavailable, read `deploy/server/compose.sh logs sync-server`. A `proximity-call-failed` line names the failed step and a status, never a secret. To turn voice off again, empty `PROXIMITY_CLIENT_SECRET` and repeat step 6.

## Back up and restore

The server saves both databases to `deploy/server/data/backups` once a day and keeps 14 days. To change that, set `BACKUP_KEEP_DAYS` in `deploy/server/.env`.

After each save, a restore drill proves the backup (ADR-0214). It restores both files into a scratch database inside the `backup` container and loads every canvas. It writes the result to `<name>-drill.txt` beside the backup, with the number of canvases and people it found. The drill needs free disk space about the size of both databases.

- **Turn on the copies in Azure Storage.** A lost disk takes the local backups with it. Follow [the guide to the copies](../azure-backup/README.md).
- To save now, run `deploy/server/compose.sh exec backup sh /backup.sh now`. It prints the name of the backup. If the drill fails, the command ends with code 3 and names the reason.
- To restore, run `deploy/server/restore.sh <name>`. It replaces everything saved since that backup. It warns you if that backup did not pass its drill.
- You don't need to close open canvases first. After a restore, each open page reloads and shows the restored board. Edits made after the backup are gone, also from each browser's local copy.

## Get an alert when something stops

The server can call an address every five minutes while all is well. It stays silent when one of these is true:

- The page, the sync server, or the sign-in service does not answer through the proxy with a valid certificate.
- The newest complete backup is over 26 hours old.
- The newest backup did not pass its restore drill.
- Azure is on, and the container does not hold both copies of the newest backup. The next round sends a missing copy again.

A monitor outside the server turns that silence into an alert.

1. Create a check at a service that expects regular calls, such as [Healthchecks.io](https://healthchecks.io). Set a period of 5 minutes and a grace time of 30 minutes.
2. Set `HEARTBEAT_URL` in `deploy/server/.env` to the address of the check.
3. Run `deploy/server/compose.sh up -d offsite`.

If an alert comes, read `deploy/server/compose.sh logs offsite`. It names what failed. The server checks itself from the inside, so it cannot notice a wrong DNS record or a closed port.

## Answer a support request

An Owner can't remove another Owner or change their role. They ask support instead, and give their reasons. The sync server emails each request to `SUPPORT_EMAIL`, which defaults to `event-storming@martinmayer.tech`. The email holds the request id.

1. To see what waits, run `deploy/server/support.sh list`.
2. To carry out a request, run `deploy/server/support.sh approve <id> "note"`.
3. To refuse it, run `deploy/server/support.sh decline <id> "note"`.

Both decisions email the Owner who asked, with your note. Approval checks the request again first. If the team changed meanwhile, nothing changes and the script names the reason.

## Update the app

1. Save a backup.
2. Run `git pull`.
3. If the server ran before the team features, run `deploy/server/team-setup.sh` with your user name once. Until then, `compose.sh` stops and names the script.
4. Run `deploy/server/compose.sh up -d --build --wait`.

The files pin the proxy and coturn. Watch their releases for security fixes, and keep the system packages of the server current.

## Check the deployment

- [ ] `https://example.com` shows the sign-in page with a valid certificate.
- [ ] `https://auth.example.com/admin/` answers 404.
- [ ] Two people on different networks see each other's stickies.
- [ ] The same two people hear each other in voice, with one of them on a mobile network. This needs the steps of "Turn on voice".
- [ ] `deploy/server/data/backups` holds two files for today, and `<name>-drill.txt` for today starts with `result=passed`.
- [ ] The Azure container holds two encrypted files for today, and one test restore worked.
- [ ] A canvas left open during that test restore reloaded, and the board shows what the backup held.
- [ ] The monitor shows a call, and alerts you after `deploy/server/compose.sh stop offsite`.
- [ ] A copy of `deploy/server/.env` is in your password manager.

`pnpm rehearse` runs these same files on one machine. It covers no public DNS, firewall, or public certificate.
