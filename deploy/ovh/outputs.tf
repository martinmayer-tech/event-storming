output "address" {
  description = "The public IPv4 address of the server."
  value       = local.address
}

output "dns_records" {
  description = "The A records that the domain needs. Terraform makes them when dns_zone has a value."
  value       = { for host in local.hosts : "${host}.${var.domain}" => local.address }
}
