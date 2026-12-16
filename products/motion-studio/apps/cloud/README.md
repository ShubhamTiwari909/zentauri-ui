# Private Motion Studio workspace

This opt-in development service gives the browser editor and remote MCP client one SQLite revision history. Each installation has one verified owner. Local editor builds and the stdio MCP keep using their existing storage.

## Try the isolated demo

Use the repository Node version (24) and pnpm 9 from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --filter @motion-studio/cloud exec playwright install chromium
CLOUD_BROWSER=1 pnpm --filter @motion-studio/cloud test
```

The Chromium test starts a temporary Vite server on loopback port 5287, an in-memory database and an OAuth fixture on ephemeral ports. It signs in the owner and an invited editor in separate profiles, saves competing revisions, checks the stale write, revokes access and signs out. No accounts, email or network credentials are needed. The HTTP tests use an actual MCP SDK client and fixture bearer tokens. The fixture never ships in the host bundle. Real issuer and Codex sign-in still require validation before launch.

## Use the editor

1. Sign in with your identity provider. As owner, open a local file or start from a sample. Choose **Projects → Save to cloud** to create a private project at revision zero. Only this action uploads the initial document.
2. In **Projects → Manage access**, enter the exact verified email and choose viewer or editor. **Create invitation** shows a one-time code. Share it privately. There is no automatic email. Codes expire after 24 hours. Revoke an old invitation before replacing it.
3. Recipients sign in, paste the code and accept. Existing members can accept another invitation in **Projects**. The service binds the grant to the verified subject and email. It never infers access by domain, aliases, case folding or project title.
4. Choose **Projects → Open** to load the latest revision. Editors can use **Save revision** on assigned projects. Viewers can inspect and download copies. The toolbar **Save** downloads locally. Unsaved edits and custom recipes live in memory. Save frequently, especially before sign-out or session expiry. Local autosave, checkpoints and service-worker registration are disabled in cloud mode.
5. Refresh projects to check for agent edits. If the revision changed, a conflicting save leaves your draft intact. Download it, reopen the latest revision and reapply edits. Owners can also save the draft as a separate cloud project.
6. Revoke a grant from the owner's project panel. Protected requests recheck membership immediately. Open pages poll every 30 seconds. Revocation cannot recall content already received. Sign-out ends the current web session. Revoke MCP tokens separately at the issuer.

## Configure a private staging environment

Use a dedicated HTTPS origin without a previous service worker. Serve the static editor at the root. Reverse proxy `/cloud/*`, `/mcp` and `/.well-known/oauth-protected-resource/mcp` to the loopback host. Preserve the canonical public Host and original Origin header, enforce TLS and a restrictive editor CSP, disable caching, and strip untrusted forwarding headers. Keep query strings, cookies, request bodies, authorization headers and invitation codes out of logs. The sign-in shell and OAuth metadata are public. A fully private static site requires a separate edge policy that preserves OAuth discovery.

Use a trusted managed authorization server with HTTPS OIDC discovery, authorization code + PKCE S256, resource indicators, short-lived bearer access tokens, and authenticated token introspection. Configure a confidential web client with redirect URI `<origin>/cloud/callback` and separately registered MCP clients. Restrict redirects and require user consent. The issuer must authorize the web service to introspect both client types, returning active, iss, sub, client_id, aud, exp, scope, token_type (Bearer), email and email_verified (true). The exact resource is `<origin>/mcp`. Use stable matching subjects across clients and authoritative verified mailbox claims. Require provider-side verification for reassigned or third-party addresses. ID tokens and caller-supplied emails are never credentials.

| Server setting                     | Required value                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| CLOUD_ORIGIN                       | Canonical HTTPS origin without a path or trailing slash                                           |
| CLOUD_ISSUER                       | Trusted HTTPS authorization server issuer                                                         |
| CLOUD_CLIENT_ID, CLOUD_SECRET      | Confidential client credentials from the secret manager                                           |
| CLOUD_MCP_CLIENTS                  | Comma-separated approved MCP client IDs, distinct from the web client                             |
| CLOUD_OWNER_SUB, CLOUD_OWNER_EMAIL | Privately verified stable owner subject and exact email                                           |
| CLOUD_DATABASE                     | Absolute file path in an access-restricted persistent directory outside the checkout and web root |
| PORT                               | Optional loopback port, default 5199                                                              |

Inject these values only into the host process. The editor receives one public build flag.

```sh
VITE_STUDIO_CLOUD=true pnpm --filter @motion-studio/editor build
pnpm --filter @motion-studio/cloud build
pnpm --filter @motion-studio/cloud start
```

Once deployed and registered with the issuer, configure an approved MCP client with the real URL. The example uses a placeholder.

```sh
codex mcp add motion-cloud --url https://studio.example.com/mcp
codex mcp login motion-cloud
```

Request `projects:read` and optionally `projects:write`. The provider must supply the verified identity claims even on MCP requests. The service exposes `list_projects`, `get_project` and `validate_project`. Editors can preview `apply_operations` against a specific revision. Review the result and repeat the same operations with the digest, a new request ID and dryRun false to commit. Retries reuse the original request ID and exact input. Only the owner can use `create_project`. Web-only administration is unavailable through MCP.

## Operational boundaries and rollback

- Use one process and a single database per owner and issuer. The SQLite file contains plaintext projects, grants, identity bindings and audit events. Restrict permissions, encrypt storage and backups, test restores and define retention before launch. Back up before upgrades. An owner or issuer change requires a deliberate migration.
- The service stores embedded assets inside project JSON. It provides no external object store, direct file tools, hosted rendering, artifact downloads, streaming sessions or background jobs. The HTTP transport accepts individual JSON POSTs. Web sessions expire at token expiry or one hour. Secure, HttpOnly cookies carry AES-256-GCM encrypted random lookup IDs. OAuth credentials remain on the host. Restarting rotates the in-memory encryption key and clears sessions and previews.
- Limits are 3 MiB per request, 2 MiB per stored revision, 65,536 SQLite pages, 600 requests per minute per process, and 32 preview workspaces lasting up to 15 minutes. Add edge throttling and monitoring before public traffic. Audit rows record project reads, revisions, operations and membership changes with a hashed subject. Configure separate redacted denial monitoring at the gateway and issuer.
- To roll back, stop the host, disable proxy routes, revoke client access at the provider and preserve the database and backups. Rebuild the editor without the cloud flag for local file editing. Never redirect protected requests to an anonymous service.
