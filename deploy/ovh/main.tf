# One OVHcloud server for the app, in the UK, paid by the month (ADR-0168).
locals {
  # chat and media are the public hosts of the proximity service (ADR-0213).
  hosts   = toset([var.domain, "sync.${var.domain}", "auth.${var.domain}", "turn.${var.domain}", "chat.${var.domain}", "media.${var.domain}"])
  address = one([for ip in data.ovh_vps.server.ips : ip if can(cidrnetmask("${ip}/32"))])
}

data "ovh_me" "account" {}

resource "ovh_vps" "server" {
  display_name   = "event-storming"
  ovh_subsidiary = data.ovh_me.account.ovh_subsidiary
  plan = [{
    plan_code    = var.plan
    duration     = "P1M"
    pricing_mode = "default"
    configuration = [
      { label = "vps_datacenter", value = "UK" },
      { label = "vps_os", value = "Ubuntu 24.04" },
    ]
  }]

  lifecycle {
    # A new order would start an empty server, and a delete would cancel this one with every canvas on it.
    prevent_destroy = true
    ignore_changes  = [plan, ovh_subsidiary, image_id, public_ssh_key]
  }
}

data "ovh_vps" "server" {
  service_name = ovh_vps.server.name
}

resource "ovh_domain_zone_record" "host" {
  for_each = var.dns_zone == null ? toset([]) : local.hosts

  zone      = var.dns_zone
  subdomain = trimsuffix(trimsuffix(each.key, var.dns_zone), ".")
  fieldtype = "A"
  ttl       = 300
  target    = local.address
}
