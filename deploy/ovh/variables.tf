variable "domain" {
  description = "The domain of the app, such as example.com. The app answers there, and uses three names below it."
  type        = string
  validation {
    condition     = can(regex("^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+[a-z]{2,}$", var.domain))
    error_message = "Write the domain in lower case with no scheme and no path, such as example.com."
  }
}

variable "dns_zone" {
  description = "The zone at OVHcloud that holds the domain. Leave it out when another company runs your DNS."
  type        = string
  default     = null
  validation {
    condition     = var.dns_zone == null ? true : (var.domain == var.dns_zone || endswith(var.domain, ".${var.dns_zone}"))
    error_message = "The domain must be the zone or a name below it."
  }
}

variable "plan" {
  description = "The server to order. Model 1 has 2 CPUs and 4 GB of memory. Model 2 has 4 CPUs and 8 GB."
  type        = string
  default     = "vps-2027-model1"
  validation {
    condition     = contains(["vps-2027-model1", "vps-2027-model2", "vps-2027-model3"], var.plan)
    error_message = "Choose vps-2027-model1, vps-2027-model2, or vps-2027-model3."
  }
}
