output "settings" {
  description = "Two of the settings for deploy/server/.env. Neither is secret."
  value       = "OFFSITE_ACCOUNT=${azurerm_storage_account.backup.name}\nOFFSITE_CONTAINER=${azurerm_storage_container.backup.name}"
}

output "rule" {
  description = "The state of the rule that protects the copies, Unlocked or Locked."
  value       = one(azurerm_storage_account.backup.immutability_policy).state
}
