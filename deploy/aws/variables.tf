variable "domain" {
  description = "The domain of the app, such as example.com. The app answers there, and uses three names below it."
  type        = string
  validation {
    condition     = can(regex("^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+[a-z]{2,}$", var.domain))
    error_message = "Write the domain in lower case with no scheme and no path, such as example.com."
  }
}

variable "ssh_public_key" {
  description = "The public half of your SSH key, as in ~/.ssh/id_ed25519.pub. Never the private half."
  type        = string
  validation {
    condition     = can(regex("^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256) [A-Za-z0-9+/=]+( [^\n]*)?\n?$", var.ssh_public_key))
    error_message = "Give one line that starts with ssh-ed25519, ssh-rsa, or ecdsa-sha2-nistp256."
  }
}

variable "ssh_from" {
  description = "The only IPv4 range that may use SSH, such as 198.51.100.7/32 for one address."
  type        = string
  validation {
    condition     = can(cidrnetmask(var.ssh_from)) && try(tonumber(split("/", var.ssh_from)[1]) >= 24, false)
    error_message = "Give an IPv4 range of /24 or smaller, such as 198.51.100.7/32. SSH must not be open to everyone."
  }
}

variable "region" {
  description = "The AWS region. London is the closest one to Manchester."
  type        = string
  default     = "eu-west-2"
}

variable "size" {
  description = "The Lightsail bundle. `medium_3_0` has 2 CPUs, 4 GB of memory, and an 80 GB disk."
  type        = string
  default     = "medium_3_0"
}

variable "route53_zone_id" {
  description = "The Route 53 zone that holds the domain. Leave it out when another company runs your DNS."
  type        = string
  default     = null
}
