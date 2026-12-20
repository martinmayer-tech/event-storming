# 0000150 REQ-001: these tests use a mock of Azure, so they need no account and create nothing.
mock_provider "azurerm" {
  override_during = plan
  mock_data "azurerm_client_config" {
    defaults = { object_id = "11111111-1111-1111-1111-111111111111" }
  }
  mock_resource "azurerm_storage_account" {
    defaults = { id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/event-storming-backup/providers/Microsoft.Storage/storageAccounts/examplebackups" }
  }
  mock_resource "azurerm_storage_container" {
    defaults = { id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/event-storming-backup/providers/Microsoft.Storage/storageAccounts/examplebackups/blobServices/default/containers/backups" }
  }
}

variables {
  account_name        = "examplebackups"
  server_principal_id = "22222222-2222-2222-2222-222222222222"
}

run "keeps_private_copies_in_london_with_no_shared_key" {
  command = plan
  assert {
    condition     = azurerm_storage_account.backup.location == "uksouth" && !azurerm_storage_account.backup.shared_access_key_enabled && !azurerm_storage_account.backup.allow_nested_items_to_be_public && azurerm_storage_container.backup.container_access_type == "private"
    error_message = "The account stays private, in London, with no shared key."
  }
}

run "protects_every_version_for_30_days" {
  command = plan
  assert {
    condition     = one(azurerm_storage_account.backup.blob_properties).versioning_enabled && one(azurerm_storage_account.backup.immutability_policy).period_since_creation_in_days == 30 && output.rule == "Unlocked"
    error_message = "Azure keeps every version for 30 days, under a rule that starts unlocked."
  }
  assert {
    condition     = one(one(one(azurerm_storage_management_policy.backup.rule).actions).version).delete_after_days_since_creation == 31 && one(one(one(azurerm_storage_management_policy.backup.rule).actions).base_blob).delete_after_days_since_modification_greater_than == 31
    error_message = "Azure deletes a copy one day after its protection ends."
  }
}

run "locks_the_rule_on_request" {
  command = plan
  variables {
    lock = true
  }
  assert {
    condition     = output.rule == "Locked"
    error_message = "The lock variable must lock the rule."
  }
}

run "gives_the_server_one_role_on_one_container" {
  command = plan
  assert {
    condition     = azurerm_role_assignment.server.scope == azurerm_storage_container.backup.id && azurerm_role_assignment.server.role_definition_name == "Storage Blob Data Contributor" && azurerm_role_assignment.server.principal_id == var.server_principal_id
    error_message = "The server may use the container and nothing else."
  }
}

run "refuses_your_own_identity_for_the_server" {
  command = plan
  variables {
    server_principal_id = "11111111-1111-1111-1111-111111111111"
  }
  expect_failures = [azurerm_role_assignment.server]
}

run "refuses_a_bad_account_name" {
  command = plan
  variables {
    account_name = "My-Backups"
  }
  expect_failures = [var.account_name]
}
