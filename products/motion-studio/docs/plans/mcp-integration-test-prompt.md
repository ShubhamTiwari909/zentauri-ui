# Motion Studio MCP · access check and integrated test prompt

Checked 2026-12-18.

## 1. Can we reach the MCP at the Vercel URL?

**No.** `https://zentauri-motion-studio-editor.vercel.app/` serves only the static editor (a Vite SPA). These paths all return `404 NOT_FOUND`: `/mcp`, `/api/mcp`, `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`. The hosted, authenticated MCP endpoint exists only as a plan (`cloud-mcp-access.md`) and has not been deployed at that origin. The editor and the MCP server share no state: the editor autosaves to browser IndexedDB, and the MCP server edits files in a local folder.

The MCP server is a **local stdio process**. Use it together with the editor like this: the AI builds and saves a `.motionstudio.json`, then you open that file in the Vercel editor with **Open**.

## 2. Why the `motion-studio` server shows `CONNECTION_CLOSED` right now

Two separate problems:

1. The registered entry (`~/.claude.json`, user scope) points at `zentauri-ui/products/motion-studio/packages/mcp/dist/cli.js`. That checkout has **no `node_modules`**, so the process dies on `Cannot find package '@modelcontextprotocol/sdk'`. I reproduced this.
2. That checkout is on `codex/motion-r2-authoring`, which only contains R1–R2. **Sessions 6–15 are not in it**: no `render_scene`, `media_*`, `plan_direction`, `composeScene`, `setDepth`, etc.

The full stack (PRs #227–#240, R2 through R15) lives on `codex/motion-r15-creative-direction`, checked out at the Multi Codex worktree below. It is already built and installed. I started `dist/cli.js` there and it completed the MCP `initialize` handshake.

### Status: fixed on 2026-12-18

`origin/main` now contains R15 (#241), so the main checkout has every session 6–15 tool. Fix applied: switched this checkout to `main`, installed dependencies under Node 22, built `packages/mcp` under Node 24, and re-registered the user-scope server. Verified over stdio: 31 tools, `render_scene` renders a Chromium frame, `media_capabilities` reports PNG (and WebM once ffmpeg is set).

Gotchas hit while building: `pnpm install` on Node 20.13.1 silently skips the Rolldown native binding (it needs Node >=20.19), and `tsdown` loads `tsdown.config.ts` only on Node with native TypeScript (24.x here). To rebuild:

```bash
source ~/.nvm/nvm.sh && nvm use 22.14.0 && pnpm install --frozen-lockfile
nvm use 24.13.0 && pnpm --filter @motion-studio/mcp build   # run from products/motion-studio
```

The registration used (the old worktree command below is no longer needed):

```bash
claude mcp add motion-studio --scope user \
  -e MOTION_STUDIO_INSPECT=1 -e MOTION_STUDIO_MEDIA=1 -e MOTION_STUDIO_FFMPEG=/opt/homebrew/bin/ffmpeg \
  -- ~/.nvm/versions/node/v22.14.0/bin/node "<repo>/products/motion-studio/packages/mcp/dist/cli.js" --dir "$HOME/Desktop/motion-studio-qa"
```

### Register the right build (original worktree-based instructions)

```bash
mkdir -p ~/Desktop/motion-studio-qa
claude mcp remove motion-studio --scope user
claude mcp add motion-studio --scope user \
  -e MOTION_STUDIO_INSPECT=1 -e MOTION_STUDIO_MEDIA=1 \
  -- node "/Users/shubham/Library/Application Support/Multi Codex/profiles/4/codex/worktrees/motion-r15/zentauri-ui/products/motion-studio/packages/mcp/dist/cli.js" --dir "$HOME/Desktop/motion-studio-qa"
```

Then restart the session (MCP servers load at session start).

Optional capabilities, all off unless configured:

| Capability | Needs |
| --- | --- |
| `render_scene` (frames, sheets, visual diff) | `MOTION_STUDIO_INSPECT=1` plus Playwright Chromium installed beside the server |
| `media_start` PNG sequence | `MOTION_STUDIO_MEDIA=1` |
| `media_start` WebM | the above plus `MOTION_STUDIO_FFMPEG=/path/to/ffmpeg` |
| MP4, GIF | Not supported |

`engines` says Node `>=20.19`; this machine runs 20.13.1. The server started fine, but if you see odd build or test failures, use a newer Node.

## 3. Prompt A: capability preflight (run first, ~1 minute)

~~~~text
You are connected to the Motion Studio MCP server. Do not create or edit any project yet.
1. List every tool you can see. State whether each of these exists: render_scene, plan_direction, media_capabilities, media_start, media_status, media_cancel, inspect_export, apply_operations.
2. Call media_capabilities and report the exact result (png-sequence, webm, ffmpeg).
3. Call get_reference for topics overview, guidance, direction, exports, and report the one-line title of each recipe you can find via list_samples with kind "recipe" (count them and list 10 ids with versions).
4. Create a throwaway project "preflight" (800x450), add one rect, call get_project with includeRevision, then call render_scene (version 1, source "reference", mode "frame", timesMs [0], widths [800]). Report the exact outcome, including "unavailable" messages verbatim.
5. Close the project. Output a table: capability | available (yes/no) | evidence.
~~~~

## 4. Prompt B: integrated "Zentauri UI launch" test (covers sessions 6–15)

Paste everything inside the block as one message.

~~~~text
You are connected to the Motion Studio MCP server (local stdio build that includes sessions 6-15). Build ONE advanced, fully editable, 12-second product-launch animation for "Zentauri UI" that exercises every capability added in sessions 6-15, then report honestly what worked. The aim is to test the product, so a clearly reported failure is more useful than a quiet workaround.

## Ground rules
- Local only: no cloud, no network, no keys. Save only inside the server workspace under qa/.
- Discover, don't guess. Before building, read get_reference topics overview, guidance, properties, direction, exports. Find recipes with list_samples kind "recipe" (ids and versions come from there). If an argument is rejected, read the error plus get_reference, fix it once, and if it still fails record it as a finding and move on.
- Atomic edit protocol for EVERY apply_operations call: (1) get_project with includeRevision true; (2) preview with dryRun true, a unique requestId and baseRevision = that revision; read changes, warnings and validation; (3) commit the identical operations with dryRun false, a fresh requestId and the returned candidateDigest. On STALE_REVISION or DIGEST_MISMATCH, re-read and re-preview. Never skip the preview.
- One owner per property: a property of an element may be animated by only one source. Follow the ownership table. If validation reports a conflict, move the effect to a different element or property and log it as a finding.
- Never invent results. If a tool reports a capability unavailable, copy the message verbatim and continue.
- Do not touch locked layers. Keep ids lowercase kebab-case.

## The piece (artboard 1440x900, one load timeline "intro", 12000 ms)
Time map: 0-2.0s logo + opening depth push-in | 1.5-3.0s title, underline | 2.5-4.5s body + dashboard reveal | 4.5-5.5s stat panel + badge | 5.5-8.5s three feature cards | 9.0-10.0s CTA | 9.4-11.9s confetti | 12.0s end of timeline.

Ownership table
- logo (group, added): recipe entrance (opacity, scale). Orbiting dots: generated by bakeSimulation, own layers.
- title (role title): chosen creative direction (Phase 3); gradientText effect only touches style.effects.
- title-underline (path, added): strokeDraw.
- body (role body): chosen creative direction.
- dashboard (role visual): circleReveal (mask properties). Depth scene gives it a pose; depth is not a track.
- stat-panel (rect with translucent fill + backdrop blur, added): glassReveal.
- badge (rect, added): polygonReveal.
- feature-card-1..3 (groups, added): applyRecipe stagger (opacity, y); liftShadow effect (shadow properties).
- cta (role action): a manual opacity+y track you author with add_track/set_keyframe; setBehavior magnetic for pointer interaction.
- confetti: bakeSimulation generated layers.

## Phases (finish each, then print a 2-line status: what was applied, what was rejected)

Phase 0, orient. create_project is not needed for the scene (Phase 1 creates it). list_samples kind "recipe"; pick the recipes for: logo entrance, card reveal (calm dashboard entrance), text entrance. Note their ids and versions.

Phase 1, scene composition (session 11). On an EMPTY project call apply_operations with one composeScene: mode "layout", brief { version 1, template "hero", sizes [[1440,900],[375,812]], roles { title "Motion that ships with your UI", body "Author once. Export to React, Vue, CSS or Web Animations.", action "Start animating", visual "dashboard" }, brand { accent "#2046d9" }, variants 2 }. Inspect the returned layouts (and any overflow warnings), preview choice 0 then choice 1, commit the better one for 1440x900, and record the role-to-element id map from get_project. If composeScene returns separate copies per size or variant, keep building on the 1440x900 copy and use the 375x812 copy only in Phase 9. Then add the extra elements from the ownership table with add_element (logo group with an ellipse and text, title-underline path, stat-panel, badge, feature-card-1..3 groups each with a title text, and a small confetti anchor point near the CTA). Create the timeline "intro" with trigger load.
Also run composeScene mode "analyze" with a deliberately 400-character headline on a scratch copy and confirm overflow is detected, but do not commit it.

Phase 2, recipes (session 8). applyRecipe: logo entrance bound to logo; card reveal bound to feature-card-1..3 with params eachMs 120 and durationMs about 840. Preview first; report the resolved timing and any conflicts.

Phase 3, creative direction (session 15). Call plan_direction (read get_reference topic "direction" for the brief shape): compare two bounded styles, "premium" and "playful", for the roles title and body (leave action alone), capture true only if inspection is available. Present the comparison (timing, layout findings, export capability) in a table, pick one with a stated reason, preview the returned candidate operations through apply_operations, then commit it. State which candidate you rejected and why.

Phase 4, visual effects (session 9). applyEffect in intro: circleReveal on dashboard (durationMs 900, centerPct [50,50], omit radiusPx so coverage is computed, startMs 2500); gradientText on title (durationMs 1200, startMs 1500); strokeDraw on title-underline (durationMs 700, startMs 2300); glassReveal on stat-panel (startMs 4500, durationMs 700); polygonReveal on badge (startMs 4700, durationMs 600); liftShadow on feature-card-1..3 (startMs 7000, durationMs 600). STRETCH: imageWipe and spotlight, each on its own small added element (imageWipe needs an image layer with a small data-URL src); if unsupported, log it.

Phase 5, depth and camera (session 12). Preview then commit setDepth: version 1, durationMs 4000, camera { perspectivePx 800, origin [0.5,0.5], dolly 0, zoom 1, to { dolly 120, zoom 1.08 } }, layers [ { id dashboard, translateZ 0, rotateX 10, rotateY -14, backface visible, to { translateZ 80, rotateX 0, rotateY 0 } }, { id stat-panel, translateZ 120, rotateX 0, rotateY 0 } ]. Report any projection or near-camera warning. Then call setDepth with depth null on a preview only (dryRun) to confirm reset works, and do not commit that.

Phase 6, procedural motion (session 13). bakeSimulation twice. (a) kind "orbit", id "logo-orbit", seed 20260101, count 12, radius 90, periodMs 2400, durationMs 2000, origin at the logo centre. (b) kind "confetti", id "cta-confetti", seed 77, count 40, durationMs 2500, spread 320, origin at the confetti anchor, palette from the brand. Determinism test (preview only): repeat (b) with the SAME seed and confirm an identical candidateDigest; repeat with seed 78 and confirm a different one. If a keyBudget or layer limit error appears, lower count and record the limit.

Phase 7, authored cta + interaction (session 10 and manual authoring). Add the cta entrance with add_track and set_keyframe (opacity 0 to 1 and y 24 to 0 over 500 ms, easeOut). Then setBehavior on cta: { version 1, preset "magnetic", radiusPx 120, maxTravelPx 12, returnMs 450 }. Preview, commit, and report whether the export analysis treats the behavior as supported, approximated or blocked.

Phase 8, choreography (session 7). composeSequence on timeline "intro" (version 1) using the ACTUAL track ids from get_project to produce the time map: logo first at atMs 0; title after logo progress 0.7; body after title progress 0.5; dashboard after body progress 0.3; stat-panel and badge after dashboard progress 0.8; feature cards after stat-panel progress 1; cta with previous true and offsetMs -100 after the cards; the confetti group at about 9400 ms (use markerId or atMs). Review the resolved placements and sourceMap in the preview before committing. Finish by confirming the end of the timeline is about 12000 ms. Also preview (not commit) scaleTime factor 1.1 on intro and check markers and stagger behave per the policy you pass.

Phase 9, responsive fit and visual evidence (sessions 11 and 6). Use composeScene mode "fit" or the saved 375x812 copy to check mobile; report overflow. Save the main project with save_project_file to qa/zentauri-launch.motionstudio.json, and the mobile copy to qa/zentauri-launch-mobile.motionstudio.json. Then call render_scene (version 1, projectId, revision, source "reference", mode "sheet", timesMs [0,1500,3000,5000,8000,10000,11900], widths [1440,768,375]); repeat with reduced true. If a load-only Vanilla CSS Web Animations export is possible, also render source "artifact" and report differences. Report every clipped or overlapping frame warning with the layer it names, fix at most two real issues using the normal preview/commit protocol, and render again to prove the fix.

Phase 10, delivery checks and media (session 14 plus exports). validate_project with target "vanilla-css-waapi-js"; read analysis.decision, issues, requiresScript and omittedIds. If "block", explain exactly why and stop exporting; if "review", list the differences and ask me before using acceptReview (do not self-approve). If allowed, export_project to qa/export. Then media_capabilities; media_start with png-sequence for rangeMs [0,2000] at fps 30, 640x360 (expect 60 frames), poll media_status until finished, and report the manifest path and SHA-256. Only if WebM is advertised, also render the full 12000 ms at 1280x720, 30 fps. Report MP4 and GIF as unsupported without attempting them.

## Final report (required format)
1. A table: Session | Capability tested | Result (verified / blocked / approximated / untested) | Evidence (tool output field, digest, id, file path).
2. A findings list: every rejected operation with its exact error code, what you changed, and whether the docs or reference text were misleading.
3. Files written (paths and sizes) and the final timeline duration, element count and track count.
4. Anything you could not test and the exact reason (environment flag, missing tool, schema limit).
5. Three suggestions for making the MCP workflow easier for an AI client.
~~~~

## 5. What each phase should prove

| Phase | Session | Expected observable result |
| --- | --- | --- |
| 1 | 11 | Hero layouts at both sizes; overflow warning for the 400-character headline; role-to-element map |
| 2 | 8 | Staggered card entrance of about 840 ms plus 2 x 120 ms offsets |
| 3 | 15 | Two independent alternatives with timing, layout and export-capability notes; one reviewed commit |
| 4 | 9 | Mask, gradient, stroke, shadow and clip tracks on separate elements; no property conflicts |
| 5 | 12 | Projected corners and a camera move; reset previews cleanly |
| 6 | 13 | Same seed gives an identical digest, a different seed gives a different digest; generated layers are editable keys |
| 7 | 10 | Behavior stored and reported with export support level |
| 8 | 7 | Resolved placements and sourceMap; timeline close to 12 s |
| 9 | 6, 11 | 3 widths x 7 times sheet, reduced-motion copy, warnings tied to layer ids |
| 10 | 14 | Validation decision, 60 PNG frames with manifest, WebM only if ffmpeg is configured |

Open `qa/zentauri-launch.motionstudio.json` in the editor (https://zentauri-motion-studio-editor.vercel.app/, **Open**) to check the same project visually and with the Timeline, Frames, Creative direction and Media panels.
