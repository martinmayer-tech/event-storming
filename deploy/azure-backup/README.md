# Keep encrypted backups in Azure Storage

The server saves its databases each day. These files create a place in Azure for encrypted copies, apart from the server (ADR-0167). Terraform creates:

- a resource group and a storage account in London, with three copies in separate data centres
- a private container
- a rule that keeps every version of every file for 30 days, also after an overwrite or a delete
- a rule that deletes a copy after 31 days
- a role for the server on that one container, and a role for you to read it

Nobody can read a copy without your secret key. Neither the server nor Azure holds that key.

**`terraform apply` starts to cost money.** Azure bills by stored size and by request. Read [the price list](https://azure.microsoft.com/pricing/details/storage/blobs/) for your region.

The copies hold the names, email addresses, and canvases of people. If a person asks you to delete their data, the copies go after 31 days.

## Before you start

You need:

- An Azure account with the right to create resources and role assignments, such as **Owner**.
- [Terraform](https://developer.hashicorp.com/terraform/install) 1.11 or later.
- The [Azure command line](https://learn.microsoft.com/cli/azure/install-azure-cli), signed in with `az login`.
- [`age`](https://github.com/FiloSottile/age) on your own computer, not on the server.

## Make the keys

1. On your own computer, make a key pair.

   ```sh
   age-keygen
   ```

2. Save the line that starts with `AGE-SECRET-KEY-1` in your password manager, and make one offline copy. Then clear the terminal. **Without this key, nobody can open the backups.**
3. Keep the public key, which starts with `age1`. The server needs it.
4. Create an identity for the server. The command prints an `appId`, a `tenant`, and the path of a certificate file.

   ```sh
   az ad sp create-for-rbac --name event-storming-backup --create-cert
   ```

5. Print the object id of that identity.

   ```sh
   az ad sp show --id <appId> --query id --output tsv
   ```

The certificate expires after one year. Set a reminder for a month before.

## Create the storage

1. Write `deploy/azure-backup/terraform.tfvars` with your own values. Git ignores this file.

   ```hcl
   account_name        = "examplebackups"
   server_principal_id = "the object id from the last step"
   ```

2. Create the storage. Read the plan before you answer `yes`. It adds six resources.

   ```sh
   cd deploy/azure-backup
   export ARM_SUBSCRIPTION_ID="$(az account show --query id --output tsv)"
   terraform init
   terraform apply
   ```

## Turn on the copies

1. Copy the certificate file to `deploy/server/data/offsite/azure.pem` on the server. Then delete it from your computer, and run `chmod 600` on the copy.
2. Set these values in `deploy/server/.env` on the server. `terraform output -raw settings` prints the first two.

   | Setting | Value |
   |---------|-------|
   | `OFFSITE_ACCOUNT` | The name of the storage account |
   | `OFFSITE_CONTAINER` | `backups` |
   | `OFFSITE_TENANT` | The `tenant` |
   | `OFFSITE_CLIENT` | The `appId` |
   | `OFFSITE_RECIPIENT` | The public key that starts with `age1` |

3. Start the copies, and read what they report.

   ```sh
   deploy/server/compose.sh up -d offsite
   deploy/server/compose.sh logs -f offsite
   ```

   Each file gives a line such as `copied 20261220T030000Z-canvas.dump.age`. A new role can take a few minutes to work, and the server tries again every five minutes.

## Restore from a copy

Try this once before people rely on the app.

1. On your own computer, fetch both files of one backup.

   ```sh
   for part in canvas identity; do
     az storage blob download --auth-mode login --account-name examplebackups --container-name backups \
       --name 20261220T030000Z-$part.dump.age --file 20261220T030000Z-$part.dump.age
   done
   ```

2. Decrypt each file. Paste the secret key, press Enter, and then press Control-D.

   ```sh
   age -d -i - -o 20261220T030000Z-canvas.dump 20261220T030000Z-canvas.dump.age
   age -d -i - -o 20261220T030000Z-identity.dump 20261220T030000Z-identity.dump.age
   ```

3. Copy both `.dump` files to `deploy/server/data/backups` on the server.
4. On the server, run `deploy/server/restore.sh 20261220T030000Z`. On a new server it warns that the backup has no drill record. The drill ran on the old server, and the drill record stays on that server. On a new server, run `deploy/server/rebuild.sh` in place of `restore.sh`. It drills the backup first (ADR-0227).
5. Delete the files from your computer. The `.dump` files are not encrypted.

For a new server, follow [the guide to one server](../server/README.md) first, and use the `.env` file from your password manager.

## Lock the rule

The rule starts unlocked, so the owner of the Azure account can still remove it. After a few days of copies and one restore, set `lock = true` in `terraform.tfvars`. Run `terraform plan`, and check that it changes the account in place. If it replaces the account, stop. Otherwise, run `terraform apply`.

**Nobody can undo the lock.** Azure then refuses to delete the account until the last copy passes its 30 days.

## Look after it

- **Renew the certificate** each year with `az ad app credential reset --id <appId> --create-cert`. Replace `azure.pem` on the server.
- **If someone broke into the server,** run the same command. The old certificate stops working, and the copies stay.
- `terraform destroy` deletes every copy that no rule protects. Run `terraform plan -destroy` first.

## Check the files

`terraform test` checks the files against a mock of Azure, and CI runs it on each pull request. `pnpm rehearse` copies and restores a backup with an emulator. Neither covers the sign-in with a certificate or the 30-day rule of a real account.
