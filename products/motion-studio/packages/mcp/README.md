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

Pass the same project ID, target, `images` setting and constraints to both tools. For example, call `validate_project` with the following arguments after opening a sample.

```json
{ "projectId": "scroll-story", "target": "vanilla-css-keyframes-js", "noScript": true }
```

A valid project can still return `analysis.decision = "block"`. In this example, the scroll helper requires JavaScript. A blocked `export_project` returns the same diagnostic in structured content and JSON text without returning code or writing files. For a `review` decision, obtain approval for the listed differences and pass the returned `reviewToken` as `acceptReview`. Recheck after edits.

Use a new output folder for a single directory rename. For an existing folder, `overwrite: true` allows replacing generated paths. The server stages files first and attempts rollback on failure. This does not provide crash recovery or isolation from other programs writing concurrently. Use `images: "separate"` with `outDir` for binary assets. Local project reads are limited to 32 MiB.

## Preview and apply a batch

Open the hero-entrance sample with `open: true`. Call `get_project` with its projectId and `includeRevision: true` to receive the document and revision. Omitting that flag preserves the existing document-only response. Use the actual revision in this example for `apply_operations`.

```json
{
  "version": 1,
  "projectId": "hero-entrance",
  "requestId": "preview-01",
  "baseRevision": 0,
  "dryRun": true,
  "target": "vanilla-css-waapi-js",
  "operations": [
    { "op": "scaleTime", "timelineId": "intro", "factor": 1.5 },
    { "op": "setEase", "trackId": "headline-y", "atMs": 375, "ease": "linear" }
  ]
}
```

1. Review changes, warnings, validation, and optional export analysis. Operations run in order, so the second command addresses the key that moved from 250 to 375 ms. A blocked export can still be edited.
2. Resend the same operations, base revision and export settings with a fresh requestId, `dryRun: false` and the returned `candidateDigest`. This is the SHA-256 of normalized project JSON encoded as UTF-8 using core's `canonicalJson`. The batch commits once in memory. Use `save_project_file` explicitly to persist it.
3. For a lost response, repeat the identical commit with its original commit requestId. The session retains up to 64 successful requests per project for 15 minutes. After closing, restarting or expiring, read the project again and compare before previewing another edit. A legacy edit also increments the revision when it changes the draft.

Each batch accepts 1–100 operations. Supply `keys` as trackId/t pairs to scale a selection from its first key. Set `markers` and `stagger` independently to `keep` or `scale`. For springs use a spring ease with `setEase`. Use `setTransform` with trackId, atMs and value for x, y, rotate or scale. Use `setTrigger` with timelineId and a complete trigger.

For STALE_REVISION or DIGEST_MISMATCH, read the current revision and review a new preview. Repair INVALID_DRAFT with the existing draft tools. If the original file's bytes changed, even whitespace, FILE_CHANGED prevents replacement. Save to another path or reopen and compare. This is a check before replacement, not a lock across processes.

To bound ruler and path sampling work, retiming cannot extend a key or marker past one hour. Existing later times can be kept or shortened. With `includeRevision: true`, a successful save reports the revision written and whether it is still current. If another save to the same path is already running, wait for it to finish and compare revisions before retrying.

## Discover and apply recipes

Call `list_samples` without arguments to get the original samples and tours. Supply `query` to search across sample, tour, preset and recipe summaries or narrow by `kind`. An exact ID ranks first, then an exact label and tag. Searching recipes for `reveal` returns card reveal before word reveal. Presets describe existing editor actions. Only recipes are accepted by `applyRecipe`. Pointer following is unsupported.

Read `motion-studio://catalog/studio/card-reveal`, or call `get_reference` with `{"topic":"catalog","id":"studio/card-reveal"}` for the definition, token pack and sample operation. To reveal three cards 80 ms apart, read the current revision and preview this batch with the actual IDs.

```json
{
  "version": 1,
  "projectId": "cards",
  "baseRevision": 0,
  "requestId": "review-cards",
  "dryRun": true,
  "target": "vanilla-css-waapi-js",
  "operations": [
    {
      "op": "applyRecipe",
      "recipeId": "studio/card-reveal",
      "version": "1.0.0",
      "bindings": { "card": ["one", "two", "three"] },
      "params": { "durationMs": 600, "eachMs": 80 }
    }
  ]
}
```

Expect six added tracks and a 760 ms end. To apply the fast token, replace 600 with `{"token":"fast"}` for a 240 ms duration and 400 ms end. Use a fresh request ID after every change. The default pack is `studio/default@1.0.0`. Pass a full literal `pack` for personal tokens and a matching `definition` for a personal recipe. Browser storage is private to the editor.

A RECIPE_CONFLICT includes the occupied timeline and track path. Set `conflicts` on the operation, for example `{"intro/card-y":"skip","intro/card-opacity":"replace"}`. Preview again after each decision. Shared staggers and paths require explicit editing first. Check the target analysis on the candidate before delivery. Commit with the same operations, target and revision, a new request ID, the returned candidateDigest and dryRun false. Save separately.
