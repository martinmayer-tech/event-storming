# Run the app on one Linux server

These files put the whole app on one server that people can reach from anywhere (ADR-0165). They include:

- a TLS proxy that gets and renews its own certificates
- a Keycloak with no public admin pages
- hourly backups of both databases, each proved by a restore drill, with encrypted copies in Azure Storage if you turn them on
- an update script that goes back to the old version when the new one fails its checks
- a rebuild script that brings a lost server back from its settings file and a backup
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
2. Add the DNS records below. The `A` record points the domain of the app, such as `example.com`, at the server's address. Give it a time to live of 300 seconds, so a rebuild can move it quickly. The other five names are `CNAME` records that point at the domain, so they follow the `A` record. Add no `AAAA` records.

   | Name | Type | What it serves |
   |------|------|----------------|
   | `example.com` | `A` | The web app that people open in the browser. |
   | `sync.example.com` | `CNAME` | The sync server. Browsers and agents keep boards in step through it, and the agent API answers here. |
   | `auth.example.com` | `CNAME` | Keycloak, which signs people in. Only the sign-in pages are public, and the admin console stays private. |
   | `turn.example.com` | `CNAME` | coturn, the relay for voice on strict networks. The proxy answers this name only to get its certificate, and coturn takes that certificate for TLS on port 5349. |
   | `chat.example.com` | `CNAME` | The proximity service, which runs voice and chat. Chat messages travel here, and a browser joins voice here. |
   | `media.example.com` | `CNAME` | The sound of voice. After a browser joins voice, its audio flows through this name. |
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

With the team features on, a board invite can add the person for you, as [Share a board by email](#share-a-board-by-email) shows.

A user name has 3 to 64 characters and starts with a letter or a digit (ADR-0234). Each character is a lower-case letter, a digit, or one of `.`, `_`, and `-`. The script refuses any other name. People sign in with their email address, and the user name shows on the Team page only.

If an invite already created the account, `add-user.sh` stops with an error. The person sets a password from the invitation email instead.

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

A server that ran the script before 0.62.0 lacks the `board-guest` role (ADR-0231). Until you add it, a board invite to a new address creates no account. To add it, run `git pull` and `deploy/server/team-setup.sh mjm` again.

### Let invited people pick a user name

From 0.63.0, an invited person sets a password on the Keycloak page, then picks a user name on an app page (ADR-0233). The script adds what that needs:

- the `account-setup` role, which marks an account whose set-up page is still open
- the user name rule in `deploy/server/user-profile.json`, with first and last names optional (ADR-0234)
- user name changes, so people can rename themselves on the Keycloak account page

A server on 0.62.0 or older lacks all three. Until you add them, a new account never sees the set-up page. To add them, run these commands on the server:

```sh
deploy/server/update.sh
deploy/server/team-setup.sh mjm
```

The script prints `Usernames follow the policy of user-profile.json, and people may change their own.` Then invite a test address in **Share**, follow the email, and check that the set-up page shows the address.

If an older invite created the account and the person never set a password, they get the old Keycloak pages. To move them to the set-up page, choose **Resend** on their pending invite.

## Share a board by email

An invite in **Share** emails the person a link to the board (ADR-0232). What happens depends on the address:

| The address | What the server does |
|-------------|----------------------|
| Belongs to a person with an account | Emails a link to the board |
| Belongs to a person who hasn't set a password | Sends the set-password email again, which ends on the board |
| Has no account, and the inviter is on the team | Creates an account and sends the set-password email, which ends on the board |
| Has no account, and the inviter is a board guest | Saves the invite only. The panel names who can invite the person. |

A new account is a board guest unless a team Owner or Admin chooses **Team member** (ADR-0231). A Member's invite always adds a guest, and so does an agent token. A board guest opens only the boards shared with them, and can't create a board or see the Team page. To make a guest a team member, choose **Make team member** on the Team page. The person keeps their boards and gets a notice email if mail is on.

The panel says whether the email went out. If mail is off or fails, the invite stays. Choose **Resend** on the pending invite to try again. Without the team features, the server sends the board link only, and a person with no account still needs `add-user.sh`.

## Turn on voice and chat

Voice and chat run in the proximity service of [proximity-voice-service](https://github.com/martinmayer-tech/proximity-voice-service), as a project of its own beside this one (ADR-0213). The service runs from `/srv/proximity`. This repository holds every edit that the app needs, so this section covers the whole install for this app. [How the proximity service joins your app](https://github.com/martinmayer-tech/proximity-voice-service/blob/e39c650735ff2ff756c3c5abe7b032d354a6dc36/deploy/shared-server/how-it-works.md) explains the parts.

The live service updates on its own schedule, as the proximity guide says (ADR-0220). `proximity.contract.json` names the contracts that this app supports: one major version, and a minimum. A newer service of the same major version works with an older app. This guide never moves a newer service back to an older commit.

The commit that `docker-compose.yml` pins is the oldest service that this app supports. Local runs and CI use it. The CI job **Joint install with the proximity service** runs these steps on a new server twice (ADR-0217, ADR-0221). The first run uses the proximity guide at the pin. The second uses the newest proximity release of the same major version. The job runs for each pull request that changes the app. `deploy/rehearsal/joint-install.sh` holds them as commands. Your server can still differ, so do every check.

**Voice and chat stay off from the update to 0.57.0 until step 8.** That version removes the old voice and chat. Do steps 1 to 4 before the update, so the gap stays short.

Two settings in `deploy/server/.env` act as the switch. The sync server takes its proximity settings only when `PROXIMITY_CLIENT_SECRET` and `PROXIMITY_PUBLIC_URL` both hold a value. `setup.sh` writes the secret and leaves the address empty, so setting the address turns voice and chat on.

Replace `example.com` and `203.0.113.10` in each command with your own values.

### Before the outage

1. Check that `chat` and `media`, one level below your domain, have the `CNAME` records of step 2 in [Set up the server](#set-up-the-server). Add any that is missing. The domain must have no `AAAA` record, unless the server also answers on IPv6. Then check that both names print the address of the server.

   ```sh
   getent ahostsv4 chat.example.com media.example.com
   ```

2. Open 7881/TCP and 7882/UDP in the firewall of your provider. Then check the server:

   - Docker Compose must be version 2.24 or later.
   - The `ip` command must print the `default` line only.
   - The `ss` command must print nothing.
   - The `available` column of `free` must show 1 GB or more.

   ```sh
   docker compose version
   ip -4 route show match 172.30.90.250
   ss -Hlntu | grep -E ':788[12] '
   free -h
   ```

3. Allow both hosts in the policy of the page. If `deploy/server/.env` already has a `VITE_CONNECT_ORIGINS` line, add the four addresses to that line instead. The `setup.sh` of this version writes the line with all four, so a new server skips this command.

   ```sh
   echo 'VITE_CONNECT_ORIGINS=https://chat.example.com,wss://chat.example.com,https://media.example.com,wss://media.example.com' >> deploy/server/.env
   ```

   `PROXIMITY_PUBLIC_URL` must stay empty until step 8. The `setup.sh` of version 0.57.0 wrote it with an address, so empty it now. Otherwise step 6 turns voice and chat on before the service exists.

   ```sh
   sed -i 's#^PROXIMITY_PUBLIC_URL=.*#PROXIMITY_PUBLIC_URL=#' deploy/server/.env
   ```

4. Save a backup, and write down the name that it prints. Also write down the running version. The undo needs both.

   ```sh
   deploy/server/compose.sh exec backup sh /backup.sh now
   git rev-parse HEAD
   ```

### The outage

5. Get the new version and build it. Then restart the app on the fixed subnet, because Docker can't change the subnet of a network in use. **The outage starts at `down`.** Never add `-v`, because it deletes the databases. If the proximity service already runs, stop it first with `(cd /srv/proximity && deploy/shared-server/compose.sh down)`. Its containers hold the app's network, so the app's `down` can't remove it.

   ```sh
   git pull
   deploy/server/compose.sh build
   deploy/server/compose.sh down
   deploy/server/compose.sh up -d --wait
   docker network inspect -f '{{(index .IPAM.Config 0).Subnet}}' event-storming-server_default
   ```

   The last command must print `172.30.90.0/24`. The app then works again, without voice and chat.

6. Add the backend's client to the realm. The script keeps a client that exists, with its secret. If the settings have no secret, it writes the client's secret, or a new one, into them. If the two secrets differ, the script changes neither secret and says which one to keep. Copy `deploy/server/.env` to your password manager again.

   ```sh
   deploy/server/proximity-setup.sh
   ```

### Install the service

7. Clone the proximity repository. Its own guide says which version to run.

   ```sh
   sudo mkdir /srv/proximity
   sudo chown "$USER": /srv/proximity
   git clone https://github.com/martinmayer-tech/proximity-voice-service.git /srv/proximity
   cd /srv/proximity
   ```

   Then do steps 3 to 8 and 10 to 12 of "Install" in `/srv/proximity/deploy/shared-server/README.md`, from `/srv/proximity`. Skip its steps 1, 2, and 9, because steps 5 to 7 here did them. Its step 10 checks the realm and changes nothing.

8. Go back to the app. Set the address, which turns voice and chat on. Then restart the sync server and the monitor.

   ```sh
   cd /srv/event-storming
   sed -i 's#^PROXIMITY_PUBLIC_URL=.*#PROXIMITY_PUBLIC_URL=https://chat.example.com#' deploy/server/.env
   grep -q '^PROXIMITY_PUBLIC_URL=https' deploy/server/.env || echo 'PROXIMITY_PUBLIC_URL=https://chat.example.com' >> deploy/server/.env
   deploy/server/compose.sh up -d --wait sync-server offsite
   ```

9. Check that the service's contract lies in the app's range. The sync server asks the service with its own token, and the script changes nothing.

   ```sh
   deploy/server/check-proximity.sh
   ```

   If it fails, update the service as [Update](https://github.com/martinmayer-tech/proximity-voice-service/blob/main/deploy/shared-server/README.md#update) in the proximity guide says. Then run the check again.

### Check voice and chat

These checks add to [Check the result](https://github.com/martinmayer-tech/proximity-voice-service/blob/e39c650735ff2ff756c3c5abe7b032d354a6dc36/deploy/shared-server/README.md#check-the-result) of the proximity guide. Run the first three from your own computer.

- [ ] Each address answers with a valid certificate, in this order: 401, 404, 401, and 404. The two 401 answers want a token, and the two 404 answers keep the health check and the admin API of LiveKit private. A certificate error means that Caddy has none for that name yet, so check its DNS record.

  ```sh
  for url in chat.example.com/api/v1/me chat.example.com/healthz media.example.com/rtc/validate media.example.com/twirp/x; do curl -sS -o /dev/null -w "%{http_code} $url\n" "https://$url"; done
  ```

- [ ] The audio port 7881/TCP answers. The command must report success.

  ```sh
  nc -vz 203.0.113.10 7881
  ```

- [ ] Nobody reaches the private ports 7880 and 1300. Both commands must fail.

  ```sh
  nc -vz -w 5 203.0.113.10 7880
  nc -vz -w 5 203.0.113.10 1300
  ```

- [ ] Two people open one board in two browsers, one of them on a mobile network. Both join **Voice**, and each lists the other under "Talking with".
- [ ] Both open **Chat** and send a message. Each panel shows both messages.
- [ ] An agent posts a chat message with a board token, as [the agent API](../../docs/agent-api.md) shows. It shows in both **Chat** panels with the agent label.
- [ ] The owner removes the second person in **Share**. That person's **Voice** and **Chat** end within seconds.
- [ ] The monitor still gets its call. With voice and chat on, the call also needs the 401 from `https://chat.example.com/api/v1/me`.

If a panel says that voice or chat is unavailable, read `deploy/server/compose.sh logs sync-server`. A `proximity-call-failed` line names the failed step and a status, never a secret.

### Turn voice and chat off

1. Empty `PROXIMITY_PUBLIC_URL` in `deploy/server/.env`, and restart the sync server and the monitor. Keep the secret, because Keycloak holds the same one.

   ```sh
   sed -i 's#^PROXIMITY_PUBLIC_URL=.*#PROXIMITY_PUBLIC_URL=#' deploy/server/.env
   deploy/server/compose.sh up -d --wait sync-server offsite
   ```

2. To remove the service as well, stop it. The fixed subnet and the realm client stay, and the app doesn't need either of them.

   ```sh
   (cd /srv/proximity && deploy/shared-server/compose.sh down)
   ```

### Undo the update to 0.57.0

Undo only until someone edits a board on the new version. After that, fix forward instead, for two reasons:

- The undo restores the backup of step 4, so it loses every board edit made since that backup.
- Version 0.48.0 has no restore epoch. A browser that opened a board on the new version keeps its newer copy, and would sync those edits back into the restored board.

1. Ask everyone to close their boards. Then stop the proximity service and the app, so no open page writes during the restore. The service holds the app's network, so it stops first. Never add `-v`.

   ```sh
   (cd /srv/proximity && deploy/shared-server/compose.sh down)
   deploy/server/compose.sh down
   ```

2. Check out the version of step 4, and start the databases.

   ```sh
   git checkout <the version of step 4>
   deploy/server/compose.sh up -d --wait postgres identity-db
   ```

3. Restore the backup of step 4, then start the app.

   ```sh
   deploy/server/restore.sh <the backup of step 4>
   deploy/server/compose.sh up -d --build --wait
   ```

The restore keeps the two tables that 0.57.0 added, `canvas_snapshots` and `restore_epoch`. Version 0.48.0 reads neither of them and starts. A later update adds both again. Before the next update, run `git switch main`.

## Back up and restore

The server saves both databases to `deploy/server/data/backups` every hour (ADR-0228). It keeps every backup for 48 hours. After that it keeps the first backup of each day, counted in UTC, for 14 days. The server then holds at most 62 backups. A fault loses at most an hour of board changes. The canvas database also holds the images and files that people upload, so each backup, offsite copy, and rebuild carries them (ADR-0252).

To change the times, set these in `deploy/server/.env`, then run `deploy/server/compose.sh up -d backup offsite`:

- `BACKUP_INTERVAL_MINUTES`, by default 60
- `BACKUP_KEEP_HOURS`, by default 48
- `BACKUP_KEEP_DAYS`, by default 14

The next backup starts one interval after the last one started.

After each save, a restore drill proves the backup (ADR-0214). It restores both files into a scratch database inside the `backup` container and loads every canvas. It writes the result to `<name>-drill.txt` beside the backup, with the number of canvases and people it found. The drill needs free disk space about the size of both databases.

- **Turn on the copies in Azure Storage.** A lost disk takes the local backups with it. Follow [the guide to the copies](../azure-backup/README.md).
- To save now, run `deploy/server/compose.sh exec backup sh /backup.sh now`. It prints the name of the backup. If the drill fails, the command ends with code 3 and names the reason.
- To restore, run `deploy/server/restore.sh <name>`. It replaces everything saved since that backup. It warns you if that backup did not pass its drill.
- You don't need to close open canvases first. After a restore, each open page reloads and shows the restored board. Edits made after the backup are gone, also from each browser's local copy.

## Get an alert when something stops

The server can call an address every five minutes while all is well. It stays silent when one of these is true:

- The page, the sync server, or the sign-in service does not answer through the proxy with a valid certificate.
- The newest complete backup is older than the backup interval plus 60 minutes, so two hours by default.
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

`deploy/server/update.sh` updates the app and checks it (ADR-0226). If the new version fails a check, the script puts the old version back. It never moves the proximity service.

1. If voice and chat are on, check the proximity service first. Run `git fetch`, then `deploy/server/check-proximity.sh origin/main`. If the check fails, follow [Update](https://github.com/martinmayer-tech/proximity-voice-service/blob/main/deploy/shared-server/README.md#update) in the proximity guide.
2. Run the update. It takes several minutes, because it builds the new version.

   ```sh
   deploy/server/update.sh
   ```

The script does these steps, and stops at the first that fails:

1. It refuses to start in these cases:

   - A tracked file has changed.
   - `origin/main` is not newer than the running version.
   - The proximity service misses the new version's contract.

2. It saves a backup and waits for its restore drill. If the backup or its drill fails, it stops.
3. It moves the checkout to the new version and starts it with `compose.sh up -d --build --wait`.
4. It checks the new version:

   - Every service starts healthy.
   - `GET /api/v1/version` names the new commit.
   - Every public address answers through the proxy.

If a check fails, the script moves back to the old commit and builds it. If the new version changed the schema, it also restores the backup of step 2. Open pages then reload. The script runs the same checks on the old version.

The script ends with one of these codes:

| Code | Meaning |
|------|---------|
| 0 | The new version runs and passed its checks. |
| 2 | The script refused, and nothing changed. It names the reason. |
| 6 | The new version failed, and the old version runs again. |
| 7 | The old version failed too. Follow the manual steps below with the backup that the script names. |

`deploy/server/last-update.txt` records these values:

- the old commit
- the new commit
- the backup
- the result

The file helps when an update stops halfway, for example after a lost connection. To update to another commit, name it, as in `deploy/server/update.sh 1a2b3c4`.

### Update by hand

> **Warning:** 0.57.0 moved the stack to a network on a fixed subnet. On the first update from an older version, Compose makes the network again but leaves healthy containers on the old one. Keycloak then can't find `identity-db`, and the stack stops. Before step 6 of that update, run `deploy/server/compose.sh down`, with no `-v`, so the volumes and their data stay. `compose.sh up` refuses to start while any container runs on an older network, and names the down.

1. Save a backup, and write down the name that it prints. Also write down the running version with `git rev-parse HEAD`.
2. Run `git fetch`.
3. If voice and chat are on, check that the live proximity service fits the new version. The check reads the SDK of `origin/main` and changes nothing.

   ```sh
   deploy/server/check-proximity.sh origin/main
   ```

   If it fails, stop here and update the service first, as [Update](https://github.com/martinmayer-tech/proximity-voice-service/blob/main/deploy/shared-server/README.md#update) in the proximity guide says. Then run the check again. Never check out an older commit in `/srv/proximity` for this app, because a newer service of the same major version works with it.

   Step 6 runs the same check. With voice and chat on, `compose.sh up` refuses to start a version whose range the service misses. To start anyway, with voice and chat broken until the service moves, set `PROXIMITY_CHECK=skip`. Without voice and chat, the check never runs.

4. Run `git pull`.
5. If the server ran before the team features, run `deploy/server/team-setup.sh` with your user name once. Until then, `compose.sh` stops and names the script.
6. Run `deploy/server/compose.sh up -d --build --wait`.

A settings file from an older version lacks the newer optional settings. `compose.sh` gives each missing one an empty value, so that feature stays off with no warning.

Compose builds without buildx, so its warning that buildx isn't installed does no harm. To silence the warning, install buildx:

- With Ubuntu's own Docker packages, run `sudo apt-get install docker-buildx`.
- With Docker's apt repository, run `sudo apt-get install docker-buildx-plugin`.

To undo an update that passed its checks, restore the backup of step 1 and check out the version of step 1. The restore loses every board edit made since the backup, so undo only before people edit boards. Leave the proximity service as it is, because the older version of the app works with it. To undo an update of the service itself, follow the proximity guide.

For the update to 0.57.0, follow "Undo the update to 0.57.0" above.

The files pin the proxy and coturn. Watch their releases for security fixes, and keep the system packages of the server current.

## Rebuild a lost server

A lost server comes back within 60 minutes, from its settings file and the newest backup (ADR-0227). The plan gives 30 minutes to steps 1 to 3, 10 to step 4, and 20 to step 5.

1. Create a server with the same public address, or point the domain's `A` record at the new address. The five `CNAME` records follow it. If your six names each have an `A` record, as Terraform makes them, point all six there. Follow [Set up the server](#set-up-the-server) up to step 4.
2. Copy the settings file from your password manager to `deploy/server/.env`, and run `chmod 600 deploy/server/.env`. If the server's folder differs from the old one, change the folders that the file names.
3. If Azure was on, copy the certificate `azure.pem` from your password manager to `deploy/server/data/offsite`.
4. Fetch the newest backup from Azure into `deploy/server/data/backups`, and decrypt it. [Restore from a copy](../azure-backup/README.md#restore-from-a-copy) gives the steps. If the old disk still reads, copy its newest backup instead.
5. Run the rebuild.

   ```sh
   deploy/server/rebuild.sh
   ```

The script takes the newest backup with both files, or the one that you name. It refuses a server whose database holds canvases, so it never replaces a live server. Use `restore.sh` for that.

- It builds every image, and drills the backup when it has no passed drill record. The copies in Azure hold none.
- It restores both databases before the sign-in service first starts, then starts the app.
- It checks the version answer and the public addresses. It also checks that the canvases and the people match the drill record.

It prints the seconds it took, and warns after 20 minutes. If voice and chat were on, install the proximity service from its own guide afterwards. The CI job **Update and rebuild rehearsal** rebuilds from cold images on each pull request and fails after 20 minutes.

## Check the deployment

- [ ] `https://example.com` shows the sign-in page with a valid certificate.
- [ ] `https://auth.example.com/admin/` answers 404.
- [ ] `curl -s https://sync.example.com/api/v1/version` names the version you installed and its commit, such as `{"product":"0.59.0","commit":"a56ac99"}`. The board menu of any board shows the same line.
- [ ] Two people on different networks see each other's stickies.
- [ ] The same two people hear each other in voice, with one of them on a mobile network. This needs the steps of "Turn on voice and chat".
- [ ] `deploy/server/data/backups` holds two files from the last hour, and their `<name>-drill.txt` starts with `result=passed`.
- [ ] The Azure container holds two encrypted files for today, and one test restore worked.
- [ ] A canvas left open during that test restore reloaded, and the board shows what the backup held.
- [ ] The monitor shows a call, and alerts you after `deploy/server/compose.sh stop offsite`.
- [ ] A copy of `deploy/server/.env` is in your password manager.

`pnpm rehearse` runs these same files on one machine. `pnpm rehearse:ops` rehearses an update, a rollback, and a rebuild. It covers no public DNS, firewall, or public certificate.
