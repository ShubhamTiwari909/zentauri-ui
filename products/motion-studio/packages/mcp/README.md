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

| Kind      | What it offers                                                                                                                                                                                                                                                                                                                                                                                |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tools     | `get_reference`, `list_samples`, `get_sample`, `create_project`, `set_project`, `get_project`, `list_projects`, `close_project`, `validate_project`, add, update and remove for elements, timelines and tracks, `set_keyframe`, `remove_keyframe`, `open_project_file`, `save_project_file`, `apply_operations` (including `applyRecipe`), `export_project`, `inspect_export`, `render_scene` |
| Resources | `motion-studio://reference`, `motion-studio://guidance`, `motion-studio://schema/project.json`, `motion-studio://samples/{id}`, `motion-studio://catalog/{id}`                                                                                                                                                                                                                                |
| Prompts   | `design-animation`, `learn-from-tour`                                                                                                                                                                                                                                                                                                                                                         |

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

## Preview a native button

Open `examples/controls.motionstudio.json` and read the revision. In `apply_operations` preview the operation below. Use the candidate digest and the same base revision for the explicit commit. Set `behavior` to `null` to remove the behavior.

```json
{ "op": "setBehavior", "target": "cta0", "behavior": { "version": 1, "preset": "magnetic" } }
```

Use `get_reference` to replay up to 128 ordered events without editing a project.

```json
{
  "topic": "behavior",
  "replay": {
    "behavior": { "version": 1, "preset": "magnetic" },
    "events": [
      { "type": "focus", "at": 0 },
      { "type": "press", "at": 75, "key": "Enter" }
    ]
  }
}
```

The second result has state `pressed` and starts at scale 1.02. Times are milliseconds. Available presets are `magnetic`, `hoverLift`, `press`, `dragX` and `dragY`. Use Vanilla CSS WAAPI JS or React CSS WAAPI TS. Bind native buttons with a single block child marked `data-ms-visual`. The host supplies the action for native clicks and `ms-swipe` events. Touch and coarse pointers disable travel. Use arrow keys for swipes.

## Preview an effect

Use `apply_operations` with the current revision and this entry in `operations`.

```json
{
  "op": "applyEffect",
  "timelineId": "intro",
  "target": "product",
  "effect": "circleReveal",
  "durationMs": 800,
  "centerPct": [50, 50],
  "ease": "linear"
}
```

For a 400 × 300 product this creates a `maskRadius` track from 0 to 250 px. Supply `radiusPx` as a pair to override it. Preview first, inspect export diagnostics, then commit the reviewed digest with a fresh request ID. Use `get_reference` with topic `properties` for the preset list and `json-schema` for structured endpoints. Sequence strokeDraw on multiple paths with increasing `startMs` values. Only standalone delivery supports these channels.

## Discover and apply recipes

Call `list_samples` without arguments to get the original samples and tours. Supply `query` to search across sample, tour, preset and recipe summaries or narrow by `kind`. An exact ID ranks first, then an exact label and tag. Searching recipes for `reveal` returns card reveal before word reveal. Presets describe existing editor actions. Only recipes are accepted by `applyRecipe`. Pointer following is unsupported.

For ranked local search, pass these arguments to `list_samples`.

```json
{
  "kind": "recipe",
  "intent": "calm dashboard entrance",
  "kinds": ["rect", "rect", "rect"],
  "ids": ["sales", "costs", "margin"],
  "targetId": "vanilla-css-waapi-js",
  "durationBudgetMs": 900,
  "reduced": false,
  "limit": 2
}
```

The first two matches are `studio/card-reveal` and `studio/blur-rise`, both 760 ms including stagger. Each result carries ordered bindings and an `outputGroup` index into the page's `supportedOutputs`. Supply real IDs in layer order or replace the placeholders. Include `text` for exact split duration. Without it, the estimate covers one piece. Pass `nextOffset` as `offset` for the next page. Use `intent: ""` to page through every recipe. Check warnings and exclusions before applying. Search uses example projects. Analyze the actual candidate for final export decisions.

The versioned index includes searchable tags, parameter bounds, a sample prompt and reduced pose. Click restarts, hover reverses on leave and scroll follows viewport progress. Send multiple compatible `applyRecipe` operations in one batch for atomic review. A failed binding or track conflict leaves the document unchanged.

Read `motion-studio://catalog/studio/card-reveal`, or call `get_reference` with `{"topic":"catalog","id":"studio/card-reveal"}` for the definition, token pack and sample operation. To reveal three cards 80 ms apart, replace the example baseRevision of zero with the current revision and preview this batch with the actual IDs.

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

## Integrate and inspect

Set `mode` on `export_project` to `component` for Vanilla or React copy files or `binding` for an experimental motion-only runtime. Omitting the mode preserves standalone export. Use `vanilla-css-waapi-js` or `react-css-waapi-ts` for bindings. Supply only load timelines with independent X, Y or opacity tracks. The server returns the manifest, including the project digest, sorted formatted file hashes, required slots, assets, install list and cleanup instructions. Use a dedicated folder. Updates with `overwrite: true` refuse collisions with unowned or locally edited files. Stale files are never pruned. There is no lock across processes.

The browser runner is optional. Install the packed server in its own local npm project. From that directory run `npm install playwright@1.65.2` and `npx playwright install chromium` once. Set `MOTION_STUDIO_INSPECT=1` in the server process environment and restart it. A missing runner yields `unavailable`. The server never installs packages on a tool call.

Call `inspect_export` on an open project with these arguments, replacing the example ID.

```json
{
  "projectId": "card",
  "target": "vanilla-css-waapi-js",
  "widths": [375, 768, 1440],
  "reducedMotion": false
}
```

Only the generated binding runtime is measured. React uses the same JavaScript file. App layout, markup, React lifecycle and visual quality need separate review. The disposable browser runs offline. The tool accepts no URL, source code or package name. It samples key times, segment quarters and curve extrema, compares offsets within 0.5 px and opacity within 0.01, and checks playback before seeking. A run can be passed, failed, incomplete or unavailable. Custom fonts and images are excluded from this controlled fixture and prevent a pass. On failure the first affected width produces three JPEG frames in a fresh workspace folder. Delete that evidence folder when finished.

Each call regenerates the artifact and measures it again. Compare artifactDigest with the export and rerun after changes. Save the result JSON to load it in the editor. The runner supports one active inspection, a 25-second deadline, up to three widths, eight slots, 96 sample times, a 1 MiB project and a 512 KiB runtime. Cancellation closes the browser. Measurement limits do not disable ordinary exports.

## Visual evidence

Use the same local Playwright installation and `MOTION_STUDIO_INSPECT=1` opt-in as binding inspection. The packed CLI has no browser dependency. Use this only with a trusted local workspace. The runner never accepts a page URL, a script, an output path or an API key.

1. Open `examples/static-site/button.motionstudio.json` with `open_project_file`. Read `get_project` with `includeRevision: true`.
2. Call `render_scene` with the actual ID and revision. This example returns a nine-cell PNG and a local `motion-frames-*/report.json` with embedded PNGs, timing, layers, issues, digests and browser metadata.

```json
{
  "version": 1,
  "projectId": "demo",
  "revision": 3,
  "source": "reference",
  "mode": "sheet",
  "timesMs": [0, 500, 1000],
  "widths": [375, 768, 1440],
  "reduced": false
}
```

3. Change source to `artifact` for an independent execution of the formatted Vanilla CSS Web Animations JavaScript standalone page, including a diff against each corresponding reference frame. This covers load timelines with embedded images. Other delivery targets and trigger replay are unavailable. Reference mode samples load motion with interactions at rest and cannot verify delivery. Keep using `inspect_export` for controlled bindings.
4. Open the same file in the editor. Choose **Frames** beside **Timing**. Scrub full and reduced previews, then **Pin as before**, close, edit and reopen. Load a report to see recorded frames at each width. Use **Play frames** for a sampled preview. Select a frame, then a clipping issue to jump to the layer and time. Move the button above the viewport, save and reopen the changed file in MCP and run again. Undo the move in the editor and verify that loading the changed report now produces a mismatch.

`frame` takes one time and width. `sheet` and `preview` produce a contact sheet and a timed set of frames. Without times, the runner probes endpoints, midpoint, boundaries, gaps and key times as the budget permits. Maximum three widths from 320 to 1920, 900 px height, scale 1, 24 captures including comparisons, 32 MiB output, 30 seconds and one active render per workspace in this server. Projects are limited to 1 MiB, 256 layers, 32 timelines, 256 tracks, 512 expanded tracks and 50,000 expanded keys. Images must be embedded PNG, JPEG or WebP. A cancelled or stale job does not publish a report. Delete finished report folders when no longer needed. They contain private project imagery.

`passed` covers only sampled observations. Drift above 0.5 CSS px or 0.01 opacity, clipping or differences over 12 channel levels in more than 0.1% of pixels result in `failed`. Overlaps and hidden terminal poses are advisory. Failed image decoding and unverifiable non-system font stacks yield `incomplete`, as do cancellation and exceeded limits. A missing runner or unsupported export yields `unavailable`. Metrics use axis-aligned bounds. These checks cannot establish design quality, text legibility or intentional occlusion. The editor verifies project and generated file digests against the current content. An offline file has no MCP revision counter. A matching digest is a freshness check, not proof of authorship.

## Schedule actions

Read `get_project` with `includeRevision: true`. Use the IDs returned for the current timeline. For the launch example in `packages/fixtures/src/choreography`, submit the following to `apply_operations` with the current project ID and revision.

```json
{
  "version": 1,
  "projectId": "launch-sequence",
  "baseRevision": 0,
  "requestId": "review-launch",
  "dryRun": true,
  "operations": [
    {
      "op": "composeSequence",
      "version": 1,
      "timelineId": "intro",
      "items": [
        { "id": "title", "trackIds": ["title-y"] },
        { "id": "panel", "trackIds": ["panel-x"], "after": { "id": "title", "progress": 0.7 } },
        { "id": "cta", "trackIds": ["cta-opacity"], "previous": true, "offsetMs": -100 }
      ]
    }
  ]
}
```

Inspect `sequences[0].placements`, `sourceMap`, warnings and capabilities. The expected final time is 1700 ms. Include a target to review delivery restrictions. To commit, repeat the reviewed inputs with a new request ID, `dryRun: false` and the returned `candidateDigest`. Any intervening track or marker edit requires a fresh review. Use local `render_scene` on the committed revision for optional thumbnails. The hosted MCP excludes rendering. See `get_reference` topic `guidance` for nested clips, labels and limits.

## Compose artboards

Create an empty project and get its revision. Pass the following as the only operation in an `apply_operations` dry run. Set the batch target to `vanilla-css-waapi-js` to check standalone delivery.

```json
{
  "op": "composeScene",
  "mode": "layout",
  "choice": 4,
  "brief": {
    "version": 1,
    "template": "hero",
    "sizes": [
      [1440, 900],
      [768, 1024],
      [375, 812]
    ],
    "roles": {
      "title": "Build with confidence",
      "body": "Ship motion your team can edit.",
      "action": "Try it",
      "visual": "dashboard"
    },
    "brand": { "accent": "#2046d9", "spacing": 8 },
    "variants": 2
  }
}
```

The response lists six `scenes` in size order, with A before B. Zero-based choice 4 selects the first mobile design. Check the role map, bounds, findings, target decision and SHA-256 digest. The offline text estimate is deterministic. Review font wrapping and contrast in the editor. Preview each choice before committing with its candidate digest, base revision and a fresh request ID. Save each result to a distinct file using `save_project_file`. To keep all sources intact, start each layout on its own empty project.

- `layout` creates static layers. Replacing existing unlocked content requires `replace: true`. The brief accepts one to six sizes and one or two variants.
- `fit` preserves layer IDs and timing. Set `brief.bindings` to map roles to existing IDs, for example `{"title":"headline","action":"button"}` on a CTA. Pass layer IDs in `pinned` and direct X or Y track IDs in `relativeTracks` to scale offsets by their parent size. Other offsets stay absolute. Resolve incompatible layers before retrying.
- `analyze` runs on the current artboard in preview only. Use choice 0. It leaves the revision unchanged.

All templates require title and action. Body is optional. The `feature-grid` template requires two to six strings in `roles.features`. A `product-showcase` requires a visual. A `hero` may omit it. Use `"dashboard"` or reference an embedded raster layer with `{"imageId":"photo","alt":"Blue shoe","aspect":1.5}`. The `cta` template uses text only. No remote asset fetches or generated scripts are needed. The editor's ZIP contains separate project files, without runtime reflow.

### Preview a camera move

For a project containing a layer named by ID `card`, send this to `apply_operations` with the returned project ID and revision.

```json
{
  "version": 1,
  "projectId": "replace-with-project-id",
  "baseRevision": 0,
  "requestId": "camera-preview",
  "target": "vanilla-css-waapi-js",
  "operations": [
    {
      "op": "setDepth",
      "depth": {
        "version": 1,
        "durationMs": 800,
        "camera": { "perspectivePx": 800 },
        "layers": [{ "id": "card", "to": { "translateZ": 200 } }]
      }
    }
  ]
}
```

Check the returned `projection` at the start, midpoint and end. A centered 200 × 100 card ends at 266.67 × 133.33 CSS pixels with a plane distance of 600. Commit the reviewed payload with a new request ID, `dryRun: false` and its `candidateDigest`. The operation replaces the whole depth scene. Send `{"op":"setDepth","depth":null}` to clear it.

### Bake a deterministic animation

Call `get_reference` with `{"topic":"simulation"}`. Send this single operation to `apply_operations` with the current project ID, base revision, version 1, a fresh request ID and `dryRun: true`.

```json
{
  "op": "bakeSimulation",
  "id": "ball",
  "origin": [60, 40],
  "spec": {
    "version": 1,
    "kind": "bounce",
    "seed": 42,
    "durationMs": 1500,
    "stepHz": 120,
    "initial": { "x": 0, "y": 0, "vx": 100, "vy": 0 },
    "gravityY": 800,
    "floorY": 200,
    "restitution": 0.5
  }
}
```

At 500 ms the ball has moved 50 px right and 100 px down from its center at (60, 40). Inspect `simulation` for layer count, keys, compact JSON bytes, measured position and opacity error, and unrounded impact times. Include a target for delivery checks. Commit the same request with a new request ID, `dryRun: false` and the reviewed `candidateDigest`. Choose another ID to append a second copy. Save the project separately.

For an orbit use `{"version":1,"kind":"orbit","seed":42,"durationMs":1500,"count":30}`. For confetti add `"spawnMs":120` and `"lifetimeMs":1000` to a confetti spec of the same duration. The last frame of a burst is transparent. Supply ordered `recordedInputs` like `[{"atMs":200,"vx":120,"vy":-80}]` for release velocities on dynamic trajectories. Live callbacks and camera projects are unsupported. The resulting layers have ordinary editable v11 keys. Keep the request if you want to change the physical parameters later.

### Local media jobs

The local stdio CLI exposes media tools only when the operator sets `MOTION_STUDIO_MEDIA=1`. Install Playwright with its matching Chromium build alongside the server and set `MOTION_STUDIO_INSPECT=1`. Optionally set `MOTION_STUDIO_FFMPEG` to an absolute trusted FFmpeg executable with ffprobe in the same directory. No binary is bundled. Leave that variable unset for PNG-only operation. Hosted jobs are disabled.

Call `media_capabilities`, open the [slider fixture](../../examples/media-fixtures/slider.motionstudio.json), and use `get_project` with `includeRevision`. Replace the ID and revision below before calling `media_start`.

```json
{
  "version": 1,
  "projectId": "slider",
  "revision": 0,
  "rangeMs": [0, 2000],
  "fps": { "num": 30, "den": 1 },
  "width": 640,
  "height": 360,
  "format": "png-sequence",
  "alpha": true,
  "sidecar": {
    "version": 1,
    "scenes": [],
    "beats": [500, 1500],
    "captions": [
      { "startMs": 0, "endMs": 1000, "text": "First" },
      { "startMs": 1000, "endMs": 2000, "text": "Second" }
    ],
    "burn": false
  }
}
```

Use `media_status` with `{"id":"<returned UUID>"}` in the same server session. A completed job returns the relative directory and SHA-256 of its manifest. Read the manifest for timestamps, frame hashes, asset digests, waveform, caption sidecar and encoder metadata. For PNG the files run from `000000.png` to `000059.png`. Use `media_cancel` with the same ID during work. Job history retains the latest 64 entries. Files remain in the workspace.

Set `format` to `webm` and `alpha` to false to encode VP9. Accepted beats create a local click track. To mix user audio, supply `audio` with `pcmWavBase64` (canonical 48 kHz mono PCM16 WAV), `trimMs`, `atMs`, `fadeMs` and `gain` (0–2). No source paths, URLs or encoder flags are accepted. Use `scenes` entries such as `[{"inMs":0,"durationMs":1100,"fadeMs":0},{"inMs":900,"durationMs":1100,"fadeMs":200}]` to overlap two trims of the selected artboard. Caption and beat times start at zero within the output.

### Compare creative directions

Create an empty 1440 × 900 project named Launch. Read its projectId and revision with get_project and includeRevision. Call `plan_direction` using those values.

```json
{
  "projectId": "launch",
  "baseRevision": 0,
  "brief": {
    "version": 1,
    "intent": "Introduce a UI kit",
    "durationMs": 12000,
    "style": "premium",
    "roles": ["logo", "dashboard", "feature", "cta"],
    "sizes": [
      [1440, 900],
      [375, 812]
    ],
    "outputs": ["react-css-waapi-ts", "mp4"],
    "maxVariants": 2,
    "maxRevisions": 2
  }
}
```

The intent is a human review note. Roles are layer IDs. Missing roles use editable placeholders. Choose minimal, premium, playful, cinematic, technical, editorial, futuristic or organic. Compare the returned changes, observations and stop reasons. MP4 stays unavailable. No project is saved.

For local visual reports only, enable MOTION_STUDIO_INSPECT=1 with Playwright Chromium and pass `capture: true` alongside the brief. Capture writes evidence under the local working directory. Review the reference report, the generated binding measurements and reduced-motion results separately.

After choosing, send the candidate's preview object unchanged to `apply_operations`. Check that candidateDigest matches the chosen digest. To commit, repeat the operation with that candidateDigest, a new requestId and dryRun false. Reuse the commit requestId only for an identical retry. Replan after any intervening edit. Saving and exporting are separate choices.
