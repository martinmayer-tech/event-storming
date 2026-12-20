terraform {
  required_version = ">= 1.11"
  required_providers {
    # From 4.21, a change of the retention rule reaches Azure without a new account.
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.21"
    }
  }
}

# The sign-in comes from the Azure command line, and the subscription from ARM_SUBSCRIPTION_ID.
provider "azurerm" {
  features {
    storage {
      # Shared keys are off, so Terraform must not read the stored data itself.
      data_plane_available = false
    }
  }
  storage_use_azuread = true
}
