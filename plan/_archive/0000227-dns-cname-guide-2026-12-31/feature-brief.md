---
title: "Feature Brief - The guides give the real DNS records"
summary: "One A record and five CNAME records, and a rebuild changes only the A record."
status: "approved"
version: "0.1.0"
---
# Feature Brief - The guides give the real DNS records

**Feature ID:** 0000227-dns-cname-guide

## Business Goal

The guides ask for six `A` records. The live domain has one `A` record at a 300-second TTL and five `CNAME` records to it. The human asked to fix the guides.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Real DNS records | As the person who runs the server, I want the guides to give the real DNS records, so that a rebuild changes only what it must. | must-have | 1 |
