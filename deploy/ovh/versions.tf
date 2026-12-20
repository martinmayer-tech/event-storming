terraform {
  required_version = ">= 1.11"
  required_providers {
    ovh = {
      source  = "ovh/ovh"
      version = "~> 2.27"
    }
  }
}

# The sign-in comes from the OVH_* variables of your shell, so no file holds it.
provider "ovh" {
  endpoint = "ovh-eu"
}
