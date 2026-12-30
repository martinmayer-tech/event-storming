# 0000149 REQ-001: these tests use a mock of AWS, so they need no account and create nothing.
mock_provider "aws" {
  override_during = plan
  mock_resource "aws_lightsail_static_ip" {
    defaults = { ip_address = "203.0.113.10" }
  }
}

variables {
  domain         = "example.com"
  ssh_public_key = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAITestKeyOnly test"
  ssh_from       = "198.51.100.7/32"
}

run "opens_ssh_to_one_address_and_only_the_listed_ports_to_everyone" {
  command = plan
  assert {
    condition     = [for p in aws_lightsail_instance_public_ports.server.port_info : p.cidrs if p.from_port == 22] == [toset(["198.51.100.7/32"])]
    error_message = "SSH must be open to ssh_from alone."
  }
  assert {
    condition = toset([for p in aws_lightsail_instance_public_ports.server.port_info : "${p.protocol} ${p.from_port}-${p.to_port}" if contains(p.cidrs, "0.0.0.0/0")]) == toset([
      "tcp 80-80", "tcp 443-443", "udp 443-443", "tcp 3478-3478", "udp 3478-3478", "tcp 5349-5349", "udp 49160-49200", "tcp 7881-7881", "udp 7882-7882",
    ])
    error_message = "The public ports differ from the list that the app needs."
  }
}

run "builds_a_4_gb_server_in_london_with_daily_snapshots" {
  command = plan
  assert {
    condition     = aws_lightsail_instance.server.availability_zone == "eu-west-2a" && aws_lightsail_instance.server.bundle_id == "medium_3_0"
    error_message = "The default is a 4 GB server in London."
  }
  assert {
    condition     = one(aws_lightsail_instance.server.add_on).type == "AutoSnapshot" && one(aws_lightsail_instance.server.add_on).status == "Enabled"
    error_message = "The server needs its daily snapshot."
  }
}

run "leaves_dns_alone_without_a_zone" {
  command = plan
  assert {
    condition     = length(aws_route53_record.host) == 0 && output.dns_records["turn.example.com"] == "203.0.113.10"
    error_message = "Without a zone, Terraform only prints the records."
  }
}

run "makes_six_records_with_a_zone" {
  command = plan
  variables {
    route53_zone_id = "Z0TESTONLY"
  }
  assert {
    condition     = toset([for r in aws_route53_record.host : r.name]) == toset(["example.com", "sync.example.com", "auth.example.com", "turn.example.com", "chat.example.com", "media.example.com"])
    error_message = "The app needs six names."
  }
}

run "refuses_ssh_from_everywhere" {
  command = plan
  variables {
    ssh_from = "0.0.0.0/0"
  }
  expect_failures = [var.ssh_from]
}

run "refuses_a_private_key" {
  command = plan
  variables {
    ssh_public_key = "-----BEGIN OPENSSH PRIVATE KEY-----"
  }
  expect_failures = [var.ssh_public_key]
}

run "refuses_a_url_as_the_domain" {
  command = plan
  variables {
    domain = "https://example.com/"
  }
  expect_failures = [var.domain]
}
