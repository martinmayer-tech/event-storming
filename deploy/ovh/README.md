# Create the server at OVHcloud

These files get one OVHcloud server in the UK for the app (ADR-0168). On 2026-12-20, OVHcloud listed it at £3.90 a month before VAT, with no long term. It has 2 CPUs, 4 GB of memory, and a 40 GB disk. The plan `vps-2027-model2` has 4 CPUs and 8 GB, at £7.40.

You can order on the OVHcloud website or with Terraform. Both give the same server.

## Order on the website

1. Order a **VPS-1** with these choices:

   - the data centre in the United Kingdom
   - **Ubuntu 24.04**, with no extra software
   - a term of one month

2. Go to [Close the server](#close-the-server).

## Order with Terraform

**`terraform apply` orders the server and pays for it** with the default payment method of your OVHcloud account.

You need an OVHcloud account with a default payment method, and [Terraform](https://developer.hashicorp.com/terraform/install) 1.11 or later.

1. [Create an API key](https://eu.api.ovh.com/createToken/) that lasts one day. Give it `GET`, `POST`, `PUT`, and `DELETE` on `/me*`, `/order/*`, and `/vps*`. If OVHcloud holds your domain, add `/domain/zone/*`. **This key can spend your money, so never write it into a file.**
2. Set the three values of the key in your shell: `OVH_APPLICATION_KEY`, `OVH_APPLICATION_SECRET`, and `OVH_CONSUMER_KEY`.
3. Write `deploy/ovh/terraform.tfvars` with your own domain. Git ignores this file.

   ```hcl
   domain = "example.com"
   ```

   If OVHcloud holds your domain, add `dns_zone = "example.com"`.

4. Read the plan, and then order.

   ```sh
   cd deploy/ovh
   terraform init
   terraform plan
   terraform apply
   ```

5. If OVHcloud does not hold your domain, add the records from the output `dns_records` at your DNS provider.
6. Delete the API key in your OVHcloud account.

## Close the server

OVHcloud sends you an email with the address, the user name, and a first password.

1. From your own computer, sign in once and choose a new password. Then sign out.

   ```sh
   ssh ubuntu@203.0.113.10
   ```

2. Copy your SSH key to the server. If you have none, run `ssh-keygen -t ed25519` first.

   ```sh
   ssh-copy-id ubuntu@203.0.113.10
   ```

3. Sign in again, get the code, and run the script that closes the server.

   ```sh
   sudo apt-get update && sudo apt-get install -y git
   git clone https://github.com/martinmayer-tech/event-storming.git
   cd event-storming
   sudo deploy/server/prepare.sh
   ```

   The script installs Docker, refuses SSH passwords, and closes every port except SSH. Docker opens the ports of the app later. To allow SSH from your own address only, add it to the command, such as `198.51.100.7/32`. If that address changes, you need the console on the OVHcloud website.

4. **Keep that window open.** Check in a second window that you can still sign in.
5. Sign out and in again, so your user can run Docker.
6. Follow [the guide to one server](../server/README.md) from step 2. If Terraform made the DNS records, start from step 5.

## Change or cancel the server

- Terraform refuses to delete the server and ignores a new `plan`. Change the size on the OVHcloud website, after a backup.
- To stop the charges, cancel the server on the website. That deletes every canvas on it, so check the [copies in Azure](../azure-backup/README.md) first.
- Keep `terraform.tfstate`. Without it, Terraform would order a second server.

## Check the files

`terraform test` checks the files against a mock of OVHcloud. It needs no account and orders nothing. CI runs it on each pull request. No test has ordered a real server.
