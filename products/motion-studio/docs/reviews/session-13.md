# Session 13 verification

Branch `codex/motion-r13-physics` from `a1d09885`, including Session 12. See [ADR 0027](../adr/0027-procedural-motion.md) for the editor demo, controls, numerical method, limits and rollback. The [MCP example](../../packages/mcp/README.md#bake-a-deterministic-animation) runs against a flat project with a free timeline ID.

| Gate        | Result                    | Evidence                                                                                                                                                                                                                                                            |
| ----------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Determinism | Passed                    | Direct, forward at 24/60/144 Hz and backward from 1500 ms give the same 750 ms pose (75, 188.603897) for seed 42. Replacing recorded releases invalidates affected checkpoints.                                                                                     |
| Numerics    | Passed                    | Analytical free fall reaches (50, 100) at 500 ms and the first floor contact at 707.106781 ms. The regression checks mechanical energy and confinement through 10 s.                                                                                                |
| Accuracy    | Passed                    | Independent fractional probes for seven presets meet 0.5 px and 0.01 opacity. The review records exact impacts and integer keys bracket them.                                                                                                                       |
| Limits      | Passed                    | Invalid inputs, budgets, interruption, cancellation during worker startup and out-of-range seeks covered.                                                                                                                                                           |
| Delivery    | Passed for tested targets | Chromium 159.0.8154.6 exercised the editor, standalone Vanilla WAAPI JS bounce and burst, and reduced motion. All 96 targets were checked for compatibility and rejection of live input. Only the standalone target was compared frame by frame for these fixtures. |

## Cost

Apple M2, macOS 26.5.2, Node 24.13.0. Seed 42, 1500 ms, standard quality, 600 seeks cycling at 60 Hz. Sampling excludes DOM and painting. Heap is the difference from a forced GC before the fixture through the end of baking, including transient allocations. Figures from one run are indicative. Bytes are compact generated JSON, excluding the original project and export wrappers.

| Fixture        |  Keys |  Bytes | Max position error (px) | p95 sample (ms) | Bake (ms) | Heap delta (MB) |
| -------------- | ----: | -----: | ----------------------: | --------------: | --------: | --------------: |
| Bounce         |    78 |   2806 |                  0.2112 |           0.007 |      21.8 |            4.14 |
| Orbit × 30     |  3700 | 130859 |                  0.3087 |           0.029 |      42.2 |            1.64 |
| Confetti × 30  |  2653 |  95213 |                  0.3136 |           0.178 |     126.6 |            6.36 |
| Confetti × 200 | 17674 | 634382 |                  0.3136 |           3.333 |     551.5 |           13.03 |

## Reproduce from the repository root

```sh
pnpm exec turbo run lint check-types test --filter=@motion-studio/core --filter=@motion-studio/engines --filter=@motion-studio/exporters --filter=@motion-studio/fixtures --filter=@motion-studio/mcp --filter=@motion-studio/editor --filter=@motion-studio/e2e --concurrency=2
MOTION_STUDIO_INSPECT=1 pnpm --filter @motion-studio/mcp test
pnpm --filter @motion-studio/engines test:browser
E2E_MATRIX=pairwise pnpm --filter @motion-studio/e2e test:e2e specs/procedural-motion.spec.ts specs/playback.spec.ts specs/advanced-timing.spec.ts --workers=2
pnpm exec turbo run test:packages --filter=@motion-studio/package-tests
pnpm --filter @motion-studio/docs build
```

Passed locally with 204 core, 59 engine, 646 exporter, 79 fixture, 97 editor and 59 inspection-enabled MCP tests. The default MCP run skips one optional browser test. Also passed 77 engine browser tests, 14 Chromium scenarios, 37 installed package checks and the 44-page docs build. The only declaration snapshot change adds core simulation types, sampling, bake operation and planner report. No rendered snapshots or project schema versions changed.
