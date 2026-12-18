# Motion Studio MCP · integrated test report (sessions 6–15)

Run 2026-12-18 against the local stdio server built from `main` (R15, #241), Chromium 159, ffmpeg 9.0.2. Prompt B from `mcp-integration-test-prompt.md`. Everything below was observed in tool output; nothing is inferred unless marked **unverified**.

## Result in one line

The authoring features all work and compose into a 12 s, 85-layer, 178-track piece, and the local media renderer produces correct PNG and WebM output. The one alarming result of the first run, a failed artifact comparison, turned out to be a **bug in the comparison harness, not in the export** (see F1 and Resolution). The remaining real limits are that **3D depth cannot be combined** with effects or recipes, and that sequencing is per timeline.

## Capability matrix

| Session | Capability | Result | Evidence |
| --- | --- | --- | --- |
| 6 | `render_scene` reference frames, sheets, reduced motion | **Verified** | 21-frame sheet (7 times × 3 widths), reduced-motion frame shows the resting pose, `report.json` per run. It surfaced two real defects (below), both fixed and re-rendered. |
| 6 | `render_scene` artifact (real export) | **Failed, then fixed** | First run: 224,214 changed pixels. Cause was the harness (F1). After the fix the same piece passes at 4 times (7–271 changed pixels). |
| 7 | `composeSequence` | **Verified** | Preview resolved `after` + progress, `previous` + offset and `atMs` exactly: underline 2340, dashboard 2550, badge 4640, CTA 9000. Digest `bf6d2262…` committed. |
| 7 | `scaleTime` | **Verified (preview only)** | ×1.1 moved 22 keys on `intro` (9500 → 10450). Affects one timeline only (F5). |
| 8 | Recipe library, `applyRecipe` | **Verified** | 50 recipes. `studio/iris-pop` on the logo; `studio/card-reveal` on 3 cards with `durationMs` 840 and `eachMs` 120 (card 3 ends at 1080). |
| 9 | `applyEffect` | **Verified 6 of 8** | circleReveal (auto radius 368 px), gradientText, strokeDraw, glassReveal, polygonReveal, liftShadow. **Untested:** imageWipe, spotlight. |
| 10 | `setBehavior` magnetic + replay | **Verified** | Replay trace idle → engaged → pressed → engaged → idle; export analysis `allow`. |
| 11 | `composeScene` layout, analyze, fit | **Verified** | 4 layouts per call (2 sizes × 2 variants). 1118 px headline at 375 px gives `OFF_SCREEN` on all 4 roles. Mobile copy committed and saved. |
| 12 | `setDepth` | **Verified standalone, blocked in combination** | 200×100 card at Z=200 projects to 266.67 × 133.33. `Unsafe camera plane` rejected; reset previews cleanly. Rejected on the main piece (F2). |
| 13 | `bakeSimulation` | **Verified** | Orbit: 12 layers, 1242 keys. Confetti: 40 layers, 4440 keys. Same seed gave digest `7e1190e9…` twice; seed +1 gave `207f8b40…`. |
| 14 | `media_start` PNG sequence | **Verified** | 60 / 60 frames, manifest SHA-256 `8c382501…`. |
| 14 | `media_start` WebM | **Verified** | 360 frames, VP9 640×400 30 fps, 261 KB. Frame at 10 s shows the confetti burst over a complete layout. |
| 14 | MP4, GIF | **Unsupported** | `media_capabilities` reports both `false`. Not attempted. |
| 15 | `plan_direction` + `directMotion` | **Verified** | 2 styles × 2 variants compared; premium · rise committed after its digest matched the planner's (`37943147…`). |
| – | `export_project` | **Verified** | `export-vanilla-waapi/` (animation.js 394 KB). Analysis said `allow`, and that was correct: in Chromium the exported page holds the right values at t = 8000. |
| – | `inspect_export`, sidecar captions and audio, editor UI | **Untested** | Not exercised in this run. |

## Findings

**F1 — The artifact comparison failed because the test harness never loaded `behavior.js` (corrected).** My first reading of this run called it a false pass by `validate_project`. That was wrong. `render_scene` serves a generated export's files from memory and aborted every request except `index.html`, `styles.css` and `animation.js`. Any project with a native behavior also generates `behavior.js`, which `animation.js` imports, so the module failed, no animation ran, and every layer showed its base style. Opening the same export in Chromium and seeking to 8000 ms showed the correct values (orbit at its final offset with opacity 0, CTA hidden, dashboard clip radius 368 px).

**F2 — `setDepth` is project-wide and rejects most other motion.** It validates every track and refused: mask, gradient, draw, blur, contrast, polygon and shadow tracks, an eased `scale`, and group opacity (14 issues). Depth therefore cannot share a project with the effects and recipes here. The tool descriptions do not say so.

**F3 — A native behavior blocks media export and owns transforms.** `setBehavior` rejected my CTA `y` track ("Only independent opacity can share its target"). `media_start` refused the project: "Bake interactions and remove depth before media export." The workaround was a separate media copy.

**F4 — `strokeDraw` misrenders on a stretched path.** A path whose viewBox differs from its frame (100 × 8 in a 260 × 8 frame) drew a ~100 px segment at draw=0 and a broken line at draw=1. Matching the viewBox to the frame (260 × 8) fixed it. The dash length appears to be computed in screen pixels.

**F5 — Recipes, direction and simulations each create their own timeline.** `composeSequence` and `scaleTime` act on one timeline, so a multi-timeline piece needs one operation per timeline and absolute offsets across them. Cross-timeline anchors are not possible.

**F6 — Baked simulations never fade out.** The orbit ended with 12 dots frozen at full opacity for the rest of the piece until I added opacity tracks. A default end fade, or a warning, would help.

**F7 — `liftShadow` rejects groups** ("missing style.effects endpoints for shadowMix"). Target a solid child layer instead.

**F8 — `composeScene` behaviors worth knowing.** It renames the project (`hero · 1440 × 900 · 1`). `analyze` with `bindings` measures the existing layers and ignores the brief's text, so a long-headline test needs `layout` with `replace: true`. `fit` re-lays only the four role layers (extra layers stay at desktop coordinates) and reported `target: "block"`.

**F9 — Responses are very large.** `get_project` on the finished piece is 217k characters, a 120-track `composeSequence` response is 369k, and every `render_scene` frame lists all 85 layers (about 25k tokens for 3 frames). A summary or `omitLayers` option would make the tools much easier on AI clients.

**F10 — Media limits.** The 150 MP budget counts width × height × frames: 1280×800 for 12 s at 30 fps (~368 MP) was refused; 640×400 (~92 MP) passed. Match the project's aspect ratio (16:10 here).

**F11 — `plan_direction` notes.** The `playful` profile lists `overshoot` as forbidden, so it is not actually bouncy. Evidence capture reported binding/reduced-motion "incomplete" because the logo's `scale` track needs a standalone export.

**F12 — Smaller notes.** Narrow `render_scene` widths crop the desktop artboard and report `viewport` errors (expected; use the mobile copy). The mobile copy from `composeScene` is static, with no motion. Legacy edit tools (`add_element`, `add_track`) each bump the revision, so the piece ended at revision 44.

## Fixes applied during the run (≤ 2, each re-rendered)

1. Orbit dots lingering all piece: added 12 opacity tracks (1700 → 2200 ms). Confirmed at t = 8000 (all opacity 0).
2. Underline visible at t = 0 / broken line: changed its viewBox to match the frame and added a hold key. Confirmed at t = 0 (hidden) and t = 8000 (single continuous line).

## Deliverables (`~/Desktop/motion-studio-qa/`)

| Path | What it is |
| --- | --- |
| `zentauri-launch.motionstudio.json` (586 KB, rev 44) | The finished piece: 1440×900, 85 layers, 6 timelines, 178 tracks, 11,900 ms, magnetic CTA. |
| `zentauri-launch-mobile.motionstudio.json` (6 KB) | 375×812 static hero layout. |
| `depth-test.motionstudio.json` (2 KB) | Standalone depth scene (card + plate, 4 s camera push-in). |
| `zentauri-launch-media.motionstudio.json` | Copy used for media. On disk it still has the behavior; the removal was made in memory only. |
| `export-vanilla-waapi/` | Generated `animation.js`, `behavior.js`, `index.html`, `styles.css`. Correct: it plays as designed in Chromium. |
| `media-da215dc3-…/` | 60 PNG frames + `manifest.json`. |
| `media-0b162baf-…/` | `movie.webm` + `manifest.json`. |
| `motion-frames-*/`, `direction-*/` | `report.json` evidence from `render_scene` and `plan_direction`. |

## Not tested / still open

imageWipe and spotlight effects; `inspect_export`; captions, beats and audio sidecars; the editor's own panels (open the saved files in the editor to compare); a full-motion 1440×900 render (the WebM is 640×400).

## Resolution (branch `fix/motion-studio-session-6-15-gaps`)

| Finding | What changed | Status |
| --- | --- | --- |
| F1 | The harness serves every generated file by extension, records any request it refuses, fails loudly if the page raises an error, and refuses to compare a page that started no animation. A Chromium test renders an artifact comparison for a project with a behavior; it fails on the old harness. | **Fixed** |
| F2 | Depth errors now name the track and property ("`extra-blur` animates blur on `title`") and every depth rejection suggests removing the tracks or building the scene in its own project. The restriction is documented in the reference. Making depth coexist with effects is a larger feature. | **Clearer; limit remains** |
| F3 | The media error lists exactly what blocks export (the layers with behaviors, the trigger timelines, depth) and the `setBehavior null` / `setDepth null` fix, on a copy. The behavior-ownership error says to keep only independent opacity. | **Clearer** |
| F4 | Export analysis warns (decision `review`) when a drawn path's viewBox does not match its frame, naming the viewBox to use. The renderer is unchanged: exact dash lengths under non-scaling stroke cannot be corrected for arbitrary stretch. | **Diagnosed and flagged** |
| F5 | Documented in the tool description and reference: recipes, directions and simulations each create a timeline, and sequencing and retiming act per timeline. Cross-timeline anchors are not added. | **Documented; limit remains** |
| F6 | `bakeSimulation` takes an optional `fadeOutMs` (default 0, so existing digests are unchanged). Tested for plain, faded and confetti bakes. | **Fixed** |
| F7 | The effect error names the layer, its type and the layer kinds the effect needs, and says to choose a child of a group. | **Clearer** |
| F8 | `fit` now checks every top-level layer, so layers it does not re-lay that fall off the new artboard are reported (`OFF_SCREEN`). Scenes report `targetId`, so the `target` verdict says which export target it is for (it had been the default target, which is why a behavior showed `block`). `analyze` semantics are documented. | **Fixed / clarified** |
| F9 | Opt-in: `get_project` `summary` (637k → 42k characters on the finished piece), `apply_operations` and `render_scene` `detail: "summary"` (render response about 25k tokens → about 2k characters). Defaults are unchanged. | **Fixed** |
| F10 | The pixel-budget error shows the arithmetic and the largest frame count that fits. | **Clearer** |
| F11 | Not changed. The `playful` profile forbids overshoot by design; capture reports the logo's scale track as needing a standalone export. | **Open (design)** |
| F12 | Not changed. Viewport findings on narrow widths are expected for a desktop artboard. | **As designed** |

Verification: core 213, engines 136, exporters 656, editor 97, cloud 7 tests pass; MCP passes 70 including the Chromium and media tests (run with `MOTION_STUDIO_INSPECT=1 MOTION_STUDIO_MEDIA=1`); type-check and lint are clean for core, exporters, mcp, editor and cloud. A rebuilt server, driven directly, rendered an artifact comparison of the finished piece as `passed` and returned the summary and error forms above.

Still open: depth with effects (F2), cross-timeline sequencing (F5), imageWipe and spotlight, `inspect_export`, captions and audio sidecars.
