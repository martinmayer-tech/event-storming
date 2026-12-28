# REQ-003: The MCP server finds the sync server at start

## Acceptance criteria

- AC-1: all four domain forms resolve to `https://sync.event-storming.domain.com`. The local forms resolve to the local sync server, and `localhost:5173` through its discovery file.
- AC-2: the order is the address health route, then the discovery file, then `sync.` plus the host.
- AC-3: when all steps fail, the process exits with code 1 and names each address tried.
- AC-4: the process refuses a discovery file that names another domain, plain http on a public host, or another API version.
- AC-5: no health or discovery request carries the token or a cookie.
- AC-6: the bundle 5 path starts the bin with a bare web address.
