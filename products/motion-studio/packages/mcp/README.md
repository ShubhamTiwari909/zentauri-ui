# @motion-studio/mcp

An [MCP](https://modelcontextprotocol.io) server that lets AI clients (Claude Code, Claude Desktop, Codex and others) create, edit, validate, save and export Motion Studio animations. It runs over stdio.

The [MCP setup guide](../../apps/docs/src/content/docs/guides/mcp.md) shows how to install the versioned GitHub release archive through `npx`.

To produce the archive and its SHA-256 checksum, run `pnpm --filter @motion-studio/mcp pack:local` from the workspace root. Both files go into `dist/release/` under this package.

For development, build and register the workspace copy:

```bash
pnpm --filter @motion-studio/mcp build
claude mcp add motion-studio -- node "$PWD/products/motion-studio/packages/mcp/dist/cli.js"
```

`--dir <folder>` sets the allowed workspace for file reads and writes. It defaults to the folder where the client starts the server. Relative paths resolve there, and paths through symlinks inside the workspace are refused.

| Kind      | What it offers                                                                                                                                                                                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tools     | `get_reference`, `list_samples`, `get_sample`, `create_project`, `set_project`, `get_project`, `list_projects`, `close_project`, `validate_project`, add, update and remove for elements, timelines and tracks, `set_keyframe`, `remove_keyframe`, `open_project_file`, `save_project_file`, `export_project` |
| Resources | `motion-studio://reference`, `motion-studio://guidance`, `motion-studio://schema/project.json`, `motion-studio://samples/{id}`                                                                                                                                                                                |
| Prompts   | `design-animation`, `learn-from-tour`                                                                                                                                                                                                                                                                         |

The docs' AI assistants guide covers registering it with each client, and [ADR 0025](../../docs/adr/0025-mcp-server.md) why it works the way it does.

## Check delivery before writing files

Pass the same project ID, target and constraints to both tools. For example, call `validate_project` with the following arguments after opening a sample.

```json
{ "projectId": "scroll-story", "target": "vanilla-css-keyframes-js", "noScript": true }
```

A valid project can still return `analysis.decision = "block"`. In this example, the scroll helper requires JavaScript. A blocked `export_project` returns the same diagnostic in structured content and JSON text without returning code or writing files. For a `review` decision, obtain approval for the listed differences and pass the returned `reviewToken` as `acceptReview`. Recheck after edits.

Use a new output folder for a single directory rename. For an existing folder, `overwrite: true` allows replacing generated paths. The server stages files first and attempts rollback on failure. This does not provide crash recovery or isolation from other programs writing concurrently. Use `images: "separate"` with `outDir` for binary assets. Local project reads are limited to 32 MiB.
