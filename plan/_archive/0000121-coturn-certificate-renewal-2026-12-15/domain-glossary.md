---
title: "Domain Glossary - coturn certificate renewal"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.73"
---
# Domain Glossary - coturn certificate renewal

**Feature:** 0000121-coturn-certificate-renewal
**Version:** 0.24.73

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Certificate reload | coturn reads `cert.pem` and `key.pem` again after `SIGUSR2`, with no restart | TLS reload | deploy, docs |
