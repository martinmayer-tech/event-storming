# Create the server on AWS

These Terraform files create one Amazon Lightsail server for the app (ADR-0166). Lightsail is the part of AWS that rents small servers at a fixed monthly price. The files create:

- an Ubuntu 24.04 server in London with 2 CPUs, 4 GB of memory, and an 80 GB disk
- a static IPv4 address
- a firewall that opens the ports of the app, and SSH to your own address only
- a daily snapshot of the disk, of which AWS keeps seven
- the four DNS records, if Route 53 holds your domain

**`terraform apply` starts to cost money.** On 2026-12-20, AWS listed this server at 24 US dollars a month before tax. Snapshots cost 0.05 dollars more for each stored GB a month. Charges stop when you delete the server.

## Before you start

You need:

- An AWS account.
- [Terraform](https://developer.hashicorp.com/terraform/install) 1.11 or later.
- The [AWS command line](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), signed in to your account. Use a short-lived sign-in, such as `aws configure sso`. Never write an access key into this folder.
- A domain that you control.
- An SSH key. If you have none, run `ssh-keygen -t ed25519`.

## Create the server

1. Write `deploy/aws/terraform.tfvars` with your own values. Git ignores this file.

   ```hcl
   domain         = "example.com"
   ssh_public_key = "ssh-ed25519 AAAA... you@laptop"
   ssh_from       = "198.51.100.7/32"
   ```

   - `ssh_public_key` is the content of the file that ends in `.pub`.
   - `ssh_from` is your public address with `/32` after it. `curl https://checkip.amazonaws.com` prints the address.
   - If Route 53 holds your domain, add `route53_zone_id` with the id of its zone.

2. Prepare Terraform, and read what it would create.

   ```sh
   cd deploy/aws
   terraform init
   terraform plan
   ```

3. Create the server, and answer `yes`.

   ```sh
   terraform apply
   ```

4. If Route 53 does not hold your domain, add the records from the output `dns_records` at your DNS provider.
5. Open a shell with the command from the output `ssh`. The first start installs Docker, so wait until `/var/lib/event-storming-ready` exists. If it never does, read `/var/log/cloud-init-output.log`.
6. Follow [the guide to one server](../server/README.md) from step 4. Steps 1 to 3 are done.

## Change the server

- **Your address changed.** Set `ssh_from` to the new one, and run `terraform apply`.
- **You need a larger server.** Terraform ignores a new `size` for a running server, because AWS would replace the server and delete its canvases. Make a snapshot in the Lightsail console, and create the larger server from it.
- Read each plan before you answer `yes`. If it says that it destroys `aws_lightsail_instance.server`, stop.

Terraform records what it created in `terraform.tfstate`. Keep that file, because without it Terraform no longer knows the server. It holds no password.

## Delete the server

`terraform destroy` deletes the server with every canvas on it. AWS deletes the automatic snapshots too. Copy the backups to another machine first. To keep a snapshot, choose **Keep snapshot** in the Lightsail console.

## Check the files

`terraform test` checks the files against a mock of AWS. It needs no account and creates nothing. CI runs it on each pull request. No test has created a real server.
