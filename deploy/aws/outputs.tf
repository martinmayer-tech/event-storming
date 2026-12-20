output "address" {
  description = "The public IPv4 address of the server."
  value       = aws_lightsail_static_ip.server.ip_address
}

output "dns_records" {
  description = "The A records that the domain needs. Terraform makes them when route53_zone_id has a value."
  value       = { for host in local.hosts : "${host}.${var.domain}" => aws_lightsail_static_ip.server.ip_address }
}

output "ssh" {
  description = "The command that opens a shell on the server."
  value       = "ssh ubuntu@${aws_lightsail_static_ip.server.ip_address}"
}
