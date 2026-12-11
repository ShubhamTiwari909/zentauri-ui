# Motion Studio in the Zentauri ecosystem

## Monorepo migration and deployment

Motion Studio runs as a separate product within Zentauri's pnpm workspace. The React/Vite editor, Astro/Starlight docs, local stdio MCP server, packages, snapshots, and examples live in [`products/motion-studio`](../../products/motion-studio/README.md). This branch imports the standalone `phase-6-exports` working tree based on `f012959e42cec3280893d1f136ffe28f117c7145`, including the uncommitted editor, export, and MCP changes. The source checkout remains available for history.

The monorepo uses Node 24 and pnpm 9.0.0. Studio keeps its TypeScript 6 and ESLint 10 tooling as well as the TypeScript 7 compiler used for specific export and package-consumer checks. The root owns the workspace, lockfile, Turbo tasks, and CI. The Studio npm packages retain their private flags.

### Build and run

From the Zentauri root:

```sh
pnpm install --frozen-lockfile
pnpm dev:studio
pnpm --filter @motion-studio/docs dev
pnpm exec turbo run build
pnpm exec turbo run lint check-types test --filter='@motion-studio/*'
pnpm --filter @motion-studio/mcp build
```

The editor runs on port 5173 and docs on port 4321. See the [MCP guide](../../products/motion-studio/apps/docs/src/content/docs/guides/mcp.md) for registering the built CLI with Codex, Claude Code or Claude Desktop.

To run all browser and package checks from the root:

```sh
pnpm --filter @motion-studio/e2e exec playwright install --no-shell chromium
pnpm exec turbo run test:browser test:packages test:e2e --filter='@motion-studio/*'
```

Use Playwright's `--with-deps` option when installing system dependencies on Linux CI. For a smaller export matrix, set `E2E_MATRIX=pairwise` before running `test:e2e`.

### Separate Vercel projects and domains

Automatic Vercel deployments from `main` are paused in the repository's project configurations for the migration. Re-enable them only when a production deployment is authorized.

| Surface       | Vercel project root                  | Framework | Output |
| ------------- | ------------------------------------ | --------- | ------ |
| Studio editor | `products/motion-studio/apps/editor` | Vite      | `dist` |
| Studio docs   | `products/motion-studio/apps/docs`   | Astro     | `dist` |

1. Import the monorepo into two separate Vercel projects. Use the listed roots, Node 24, and the root pnpm lockfile. Enable **Include source files outside of the Root Directory in the Build Step** in both projects. The apps' `vercel.json` files supply their filtered build commands and output directories. Keep docs deployment skipping disabled until changes to the sibling ADR directory trigger a build reliably. [Vercel monorepos](https://vercel.com/docs/monorepos)
2. Attach the editor's custom domain and an optional docs hostname, apply the DNS records Vercel provides, and verify HTTPS. The editor can use either a dedicated subdomain or its own standalone domain. [Vercel custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
3. Set `VITE_STUDIO_DOCS_URL` on the editor project. Set `STUDIO_DOCS_SITE_URL` and `STUDIO_EDITOR_URL` on the docs project for the canonical site and editor link. Set `NEXT_PUBLIC_MOTION_STUDIO_URL` on the existing Zentauri UI project to enable the link in Motion Lab. Use full HTTPS URLs and rebuild after adding or changing these build-time variables.
4. Serve the editor at the root of its own origin so its service worker controls only Studio. The editor config revalidates the app shell and service worker and permits hashed assets to be cached as immutable. Check install, offline reload, update prompts, and opening and exporting a project on the intended domain.
5. If users already have projects on another hostname, keep that hostname available while they download their `.motionstudio.json` files and import them into the new site. IndexedDB and installed PWAs are origin-specific. Roll back releases on the same origin so existing local projects stay accessible.

### Verify the docs policy locally

The docs send the same Content Security Policy in Astro preview and on Vercel. The build checks every page against the reviewed Starlight script hashes in `vercel.json`. If a Starlight upgrade changes the generated scripts, review the new markup before updating the hashes. Run the Chromium check after updating the policy or docs dependencies:

```sh
pnpm --filter @motion-studio/e2e exec playwright test --config playwright.docs.config.ts
```

## Paid product assessment

**Recommendation:** Use the local editor and portable code exports to attract frontend engineers, creative developers, and agencies. Sell a hosted workspace for keeping animation projects in sync, reviewing them, and letting coding agents work on the same projects. The current repo is ready for a local-first preview once the launch gates below are resolved. Accounts, subscriptions, storage, and authenticated remote MCP still need to be built.

The first workflow to demonstrate is **brief → agent-created project → visual edits → runnable frontend code**. Start with the React, Tailwind and Motion workflow that matches Zentauri UI, and use the reference player's parity checks to demonstrate that a shipped animation behaves as previewed. The source currently tests 96 framework, styling, engine, and language combinations. Market the engines and combinations actually available in the shipping build. Rive already markets agent-assisted animation through its CLI, and Jitter sells higher-quality and team export workflows. The differentiation to validate is editable code in the customer's own web stack plus a shared project the editor and agent can both update. [Rive plans and agent workflow](https://rive.app/pricing) · [Jitter plans](https://jitter.video/pricing/)

| Offer                      | Customer gets                                                                                                                              | Pricing hypothesis                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Free Local                 | Offline editor, samples, local project library, project JSON, supported code exports, and local MCP through a distributable CLI when ready | Free                                           |
| Pro Hosted                 | Private cloud projects, cross-device sync, revision history, shareable previews, and authenticated MCP for those projects                  | Test $19 per creator per month                 |
| Team, after Pro validation | Shared workspaces, roles, branded presets, project review and approval, and team billing                                                   | Test $39 per editor per month if teams need it |

The prices are test offers in USD. Run a pilot with 5–10 agencies or frontend teams using real work. Measure time to first runnable export, whether they ship a code export, weekly repeat usage, usage of remote MCP with a saved project, and willingness to subscribe at the pilot price. Use those results to decide whether hosted MCP and reviews justify building the Team plan.

### First paid release

1. Finish the license and name decisions, ship a stable editor preview, and document the local MCP setup. For a wider launch, package and test the CLI in a clean customer environment so installation does not require cloning the repo.
2. Build a separate Studio backend deployment for identity, project ownership, versioned storage, entitlements, and export artifacts. Store migrated project JSON with revision IDs and handle stale writes so offline edits and MCP updates can be reconciled. Offer JSON download and account deletion. All cloud actions check plan and ownership server-side. If Stripe is selected, update entitlements through verified, idempotent subscription webhooks and define what happens to existing project data when a plan expires. [Stripe subscription webhooks](https://docs.stripe.com/billing/subscriptions/webhooks)
3. Add a **separate** Streamable HTTP MCP entry point over the project service. The current local MCP has an in-memory workspace and filesystem tools, and `--dir` sets a base for relative paths. Reuse the schema, edit operations and exporters in the hosted implementation. Expose project-ID-based operations and return downloadable export artifacts. Keep local filesystem tools out of the hosted tool list. Use MCP OAuth discovery, resource-bound tokens, and scoped read/write/export permissions. Test cross-workspace isolation, plan revocation, concurrent browser/agent updates, and the full OAuth flow in the target MCP clients. [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [MCP authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)
4. Keep private infrastructure and any proprietary hosted implementation in a private Zentauri service repository. The existing `zentauri-ui` GitHub repository is public, so moving the editor into it is a source-distribution decision. Studio's client and portable SDK can live in the public monorepo while subscription value comes from the managed service. Keep entitlement enforcement and secrets on the service side. [Zentauri UI repository](https://github.com/ShubhamTiwari909/zentauri-ui)

### Decisions before public import or launch

- **Source license and name.** Motion Studio's package manifests declare MIT and the README calls it proposed. No tracked license file was found in the source baseline. Confirm the copyright and contributor rights, adopt the intended license with notices for source and bundled assets, and check the product name, domain and npm scope before public import or distribution. MIT permits selling and redistribution under its terms, which supports charging for the hosted workflow. [MIT License](https://opensource.org/license/mit)
- **GSAP scope.** `PRODUCT.md` records a December 7, 2026 clearance for GSAP including live preview in the editor. The current GSAP terms restrict certain competing visual builders and require prior written consent for prohibited uses. Confirm what the recorded clearance covers for public source distribution, the paid Zentauri editor, and GSAP code export. If a surface falls outside the clearance, omit GSAP from that shipping surface, including its bundles and export/MCP target list as applicable. Launch with the reference player and cleared targets such as Motion, WAAPI and CSS keyframes where supported. [GSAP Standard License](https://gsap.com/community/standard-license/)
