# Session 15 · Local review

Based on Session 14 at 93f47582. The isolated implementation is 8147ffba. The next commit contains the integration and verification updates. See [ADR 0029](../adr/0029-creative-direction.md) and the [runnable brief](../../packages/mcp/README.md#compare-creative-directions).

## Editor demo

1. Open [the editable UI kit launch](../../examples/direction/launch.motionstudio.json) or a new project, then choose **Creative direction** on the timeline toolbar. Missing role IDs become editable placeholders. The editor uses the current stage by default. Select Also fit 375 × 812 to include phone bounds for the roles. Other layers keep their existing layout.
2. Compare Rise and Slide with the shared playhead or jump to a scene. Change Style with the keyboard. Review the output decisions, settle times and geometry issues. Turn off Fit clipping to review the initial frames.
3. Choose Keep original to dismiss. Reopen and apply Slide. Undo once. Use Save or Export only when ready.

## Local verification

| Area                 | Result                        | Observation                                                                                                                                                                                                                                                                        |
| -------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repeatability        | Passed                        | The default launch starts at 0, 1500, 5000 and 9500 ms and ends at 12000 ms. Test and packaged CLI digests matched. Rise starts with 1e6e4c816d and Slide with cc55eaff70.                                                                                                         |
| Capability reporting | Passed for the tested targets | Both generate React CSS WAAPI TypeScript. MP4 is unavailable. Preview without inspection produces no visual verdict. No model or hosted calls are required.                                                                                                                        |
| Bounded work         | Passed for the fixture        | Two candidates and up to two fit attempts per candidate. The mobile CTA moved from x 330 to 255 on a 375 px stage. Fit history retains failed measurements. Existing content and color are preserved.                                                                              |
| Consent              | Passed                        | Packaged stdio review and both operation previews left revision 0 and an empty directory. The commit tests reject a changed digest and stale revision. Retrying the identical request leaves revision 1. Keyboard cancel and single undo passed at 1024 × 768 with reduced motion. |
| Browser evidence     | Passed for the local launch   | Apple silicon macOS, Chromium 159.0.8154.6. Reference captures at 750, 3250, 7250 and 10750 ms at 375 and 1440 px for each candidate gave 16 frames. Both controlled React bindings passed normal and reduced measurements.                                                        |
| Aesthetic preference | Pending human review          | Six pairs are available for scoring. The recommendation is based on sampled issues and reading time. It cannot establish that viewers prefer one style.                                                                                                                            |

The first 1440 px layout clipped in a 375 px binding. Limiting width fixed the binding, while the reference still caught a 173 px left offset. The final implementation fits placeholder origins and bounds to the common viewport area. This trades desktop coverage for portability. The renderer tests widths at a fixed 900 px height. They do not reproduce a physical phone or host application.

## Benchmark

The same local source is reviewed against a fixed minimal entrance without repair. The candidate has two variants with a two-repair budget. On one run the baseline and alternatives together took 1–16 ms per case, excluding browser capture, startup and scoring by people. These times are observations, not a performance guarantee.

Entrance, SVG logo, text, data, reduced launch and mobile CTA produced candidates. Scroll and interactive CTA returned DIRECTION_SOURCE because the load-only planner preserves existing triggers. No generated React bundle failed in the six supported cases. Unsupported MP4 is counted separately. Both launch alternatives had zero sampled issues. Rise offered 10 s of settled time versus 9.27 s for Slide. This scoring rule systematically favors faster arrivals. Manual fixes and reviewer scores remain unknown.

## Reproduce from the repository root

```sh
pnpm exec turbo run lint check-types test --filter=@motion-studio/core --filter=@motion-studio/exporters --filter=@motion-studio/editor --filter=@motion-studio/fixtures --filter=@motion-studio/mcp --filter=@motion-studio/e2e
pnpm exec turbo run test:packages --filter=@motion-studio/package-tests
MOTION_STUDIO_INSPECT=1 E2E_MATRIX=pairwise pnpm --filter @motion-studio/e2e test:e2e specs/creative-direction.spec.ts specs/recipes.spec.ts specs/retime.spec.ts specs/inspection.spec.ts --workers=1
DIRECTION_REPORT="$PWD/scorecard.json" DIRECTION_GALLERY="$PWD/pairs" pnpm --filter @motion-studio/mcp exec vitest run src/direction/benchmark.test.ts
```

Keep the scorecard away from reviewers until they have rated each A/B pair on hierarchy, intent and pacing. The reduced case is a control. Its two minimal profiles may be indistinguishable.

Core 207, editor 97, fixtures 79, default MCP 60 and installed packages 37 passed. One optional MCP test was skipped. Two exporter tests exceeded five seconds under load. A single-worker retry with a 60000 ms CLI timeout passed all 649. Lint and type checks passed all 16 tasks. The pairwise browser run passed 18 Chromium scenarios. Firefox and WebKit were skipped. The editor uses a fixed dark palette under both system color preferences. No published API or baseline snapshot changed.

## Integration limits

No media job is created here. Continue using the separate explicit export workflow. The current planner uses concrete keys and role frames without requiring recipe, simulation or media tools. Disable capture and set maxRevisions to zero for a review without browser evidence or automatic fit. Remove the tool, operation and toolbar entry to roll back authoring. Existing accepted projects retain ordinary v11 layers and keys.
