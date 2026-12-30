# One Lightsail server for the app (ADR-0166). It installs Docker and leaves the app to deploy/server.
locals {
  name  = "event-storming"
  # chat and media are the public hosts of the proximity service (ADR-0213).
  hosts = toset([var.domain, "sync.${var.domain}", "auth.${var.domain}", "turn.${var.domain}", "chat.${var.domain}", "media.${var.domain}"])

  # The same list as the firewall table in deploy/server/README.md. Lightsail closes every other port.
  public_ports = [
    { protocol = "tcp", from = 80, to = 80 },
    { protocol = "tcp", from = 443, to = 443 },
    { protocol = "udp", from = 443, to = 443 },
    { protocol = "tcp", from = 3478, to = 3478 },
    { protocol = "udp", from = 3478, to = 3478 },
    { protocol = "tcp", from = 5349, to = 5349 },
    { protocol = "udp", from = 49160, to = 49200 },
    # The audio of the proximity service, which runs as a project of its own (ADR-0213).
    { protocol = "tcp", from = 7881, to = 7881 },
    { protocol = "udp", from = 7882, to = 7882 },
  ]
}

resource "aws_lightsail_key_pair" "admin" {
  name       = local.name
  public_key = trimspace(var.ssh_public_key)
}

resource "aws_lightsail_instance" "server" {
  name              = local.name
  availability_zone = "${var.region}a"
  blueprint_id      = "ubuntu_24_04"
  bundle_id         = var.size
  ip_address_type   = "ipv4"
  key_pair_name     = aws_lightsail_key_pair.admin.name
  user_data         = file("${path.module}/first-boot.sh")

  # AWS keeps the last seven daily copies of the whole disk, and deletes them with the server.
  add_on {
    type          = "AutoSnapshot"
    snapshot_time = "03:00"
    status        = "Enabled"
  }

  lifecycle {
    # A change of these values would replace the server and delete every canvas on it.
    ignore_changes = [availability_zone, blueprint_id, bundle_id, key_pair_name, user_data]
  }
}

resource "aws_lightsail_static_ip" "server" {
  name = local.name
}

resource "aws_lightsail_static_ip_attachment" "server" {
  static_ip_name = aws_lightsail_static_ip.server.name
  instance_name  = aws_lightsail_instance.server.name
}

resource "aws_lightsail_instance_public_ports" "server" {
  instance_name = aws_lightsail_instance.server.name

  port_info {
    protocol  = "tcp"
    from_port = 22
    to_port   = 22
    cidrs     = [var.ssh_from]
  }

  dynamic "port_info" {
    for_each = local.public_ports
    content {
      protocol  = port_info.value.protocol
      from_port = port_info.value.from
      to_port   = port_info.value.to
      cidrs     = ["0.0.0.0/0"]
    }
  }
}

resource "aws_route53_record" "host" {
  for_each = var.route53_zone_id == null ? toset([]) : local.hosts

  zone_id = var.route53_zone_id
  name    = each.key
  type    = "A"
  ttl     = 300
  records = [aws_lightsail_static_ip.server.ip_address]
}
