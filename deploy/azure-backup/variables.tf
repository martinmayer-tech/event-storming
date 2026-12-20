variable "account_name" {
  description = "The name of the new storage account. Nobody else in Azure may use the same name."
  type        = string
  validation {
    condition     = can(regex("^[a-z0-9]{3,24}$", var.account_name))
    error_message = "Use 3 to 24 lower-case letters and digits."
  }
}

variable "server_principal_id" {
  description = "The object id of the identity that the server signs in with. Never your own."
  type        = string
  validation {
    condition     = can(regex("^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$", var.server_principal_id))
    error_message = "Give the object id that `az ad sp show` prints, in lower case."
  }
}

variable "region" {
  description = "The Azure region. UK South is in London."
  type        = string
  default     = "uksouth"
}

variable "keep_days" {
  description = "The days that nobody can change or delete a copy. Azure deletes it one day later."
  type        = number
  default     = 30
  validation {
    condition     = var.keep_days >= 1 && var.keep_days <= 365 && floor(var.keep_days) == var.keep_days
    error_message = "Give a whole number from 1 to 365."
  }
}

variable "lock" {
  description = "Set to true after a proven copy and a proven restore. Nobody can undo it."
  type        = bool
  default     = false
}
