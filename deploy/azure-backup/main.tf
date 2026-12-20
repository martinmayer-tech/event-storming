# A storage account for encrypted backups alone (ADR-0167).
data "azurerm_client_config" "me" {}

resource "azurerm_resource_group" "backup" {
  name     = "event-storming-backup"
  location = var.region
}

resource "azurerm_storage_account" "backup" {
  name                            = var.account_name
  resource_group_name             = azurerm_resource_group.backup.name
  location                        = azurerm_resource_group.backup.location
  account_kind                    = "StorageV2"
  account_tier                    = "Standard"
  account_replication_type        = "ZRS"
  shared_access_key_enabled       = false
  min_tls_version                 = "TLS1_2"
  https_traffic_only_enabled      = true
  allow_nested_items_to_be_public = false

  blob_properties {
    versioning_enabled = true
  }

  # Every version of every file stays for this time, also after an overwrite or a delete.
  immutability_policy {
    allow_protected_append_writes = false
    period_since_creation_in_days = var.keep_days
    state                         = var.lock ? "Locked" : "Unlocked"
  }
}

resource "azurerm_storage_container" "backup" {
  name                  = "backups"
  storage_account_id    = azurerm_storage_account.backup.id
  container_access_type = "private"
}

resource "azurerm_storage_management_policy" "backup" {
  storage_account_id = azurerm_storage_account.backup.id
  rule {
    name    = "delete-old-backups"
    enabled = true
    filters {
      blob_types   = ["blockBlob"]
      prefix_match = ["${azurerm_storage_container.backup.name}/"]
    }
    actions {
      base_blob {
        delete_after_days_since_modification_greater_than = var.keep_days + 1
      }
      version {
        delete_after_days_since_creation = var.keep_days + 1
      }
    }
  }
}

# The server writes to one container. It cannot see the account or change the rules above.
resource "azurerm_role_assignment" "server" {
  scope                = azurerm_storage_container.backup.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = var.server_principal_id

  lifecycle {
    precondition {
      condition     = var.server_principal_id != data.azurerm_client_config.me.object_id
      error_message = "Give the server an identity of its own. Yours can remove the rules that protect the backups."
    }
  }
}

# You read the copies when you restore one.
resource "azurerm_role_assignment" "you" {
  scope                = azurerm_storage_container.backup.id
  role_definition_name = "Storage Blob Data Reader"
  principal_id         = data.azurerm_client_config.me.object_id
}
