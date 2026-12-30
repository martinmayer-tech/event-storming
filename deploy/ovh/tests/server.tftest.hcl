# 0000151 REQ-001: these tests use a mock of OVHcloud, so they need no account and order nothing.
mock_provider "ovh" {
  mock_data "ovh_me" {
    defaults = { ovh_subsidiary = "GB" }
  }
  mock_resource "ovh_vps" {
    defaults = { name = "vps-example.vps.ovh.net" }
  }
  mock_data "ovh_vps" {
    defaults = { ips = ["2001:db8::10", "203.0.113.10"] }
  }
}

variables {
  domain = "example.com"
}

run "orders_a_4_gb_server_in_the_uk_by_the_month" {
  command = plan
  assert {
    condition     = one(ovh_vps.server.plan).plan_code == "vps-2027-model1" && one(ovh_vps.server.plan).duration == "P1M" && one(ovh_vps.server.plan).pricing_mode == "default"
    error_message = "The order is the smallest server, with no long term."
  }
  assert {
    condition     = { for item in one(ovh_vps.server.plan).configuration : item.label => item.value } == { vps_datacenter = "UK", vps_os = "Ubuntu 24.04" }
    error_message = "The server runs Ubuntu 24.04 in the UK."
  }
}

run "prints_the_ipv4_records_and_leaves_dns_alone_without_a_zone" {
  command = apply
  assert {
    condition     = length(ovh_domain_zone_record.host) == 0 && output.dns_records["turn.example.com"] == "203.0.113.10"
    error_message = "Without a zone, Terraform only prints the IPv4 records."
  }
}

run "makes_six_records_for_a_name_below_the_zone" {
  command = apply
  variables {
    domain   = "app.example.com"
    dns_zone = "example.com"
  }
  assert {
    condition     = toset([for record in ovh_domain_zone_record.host : "${record.subdomain} ${record.target}"]) == toset(["app 203.0.113.10", "sync.app 203.0.113.10", "auth.app 203.0.113.10", "turn.app 203.0.113.10", "chat.app 203.0.113.10", "media.app 203.0.113.10"])
    error_message = "The app needs its domain and five names below it."
  }
}

run "puts_the_app_on_the_zone_itself" {
  command = apply
  variables {
    dns_zone = "example.com"
  }
  assert {
    condition     = toset([for record in ovh_domain_zone_record.host : record.subdomain]) == toset(["", "sync", "auth", "turn", "chat", "media"])
    error_message = "A domain that equals its zone has an empty subdomain."
  }
}

run "refuses_a_zone_that_does_not_hold_the_domain" {
  command = plan
  variables {
    dns_zone = "ample.com"
  }
  expect_failures = [var.dns_zone]
}

run "refuses_an_unknown_plan" {
  command = plan
  variables {
    plan = "vps-2027-model4"
  }
  expect_failures = [var.plan]
}
