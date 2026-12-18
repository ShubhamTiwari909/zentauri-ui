# Session 14 verification

Based on a1d09885. The isolated implementation is 8cc10714. The integration commit adds the editor entry, server registration, packaging changes and CI coverage. See [ADR 0028](../adr/0028-local-media.md) for the walkthrough and limits, and the [MCP example](../../packages/mcp/README.md) for job inputs.

## Recorded checks

Tested locally on Apple silicon macOS with Chromium 159.0.8154.6 and FFmpeg 9.0.2. The following measurements apply to this environment.

| Area | Status | Evidence |
| --- | --- | --- |
| Clock | Passed | 1001 ms at 30000/1001 fps gives 30 increasing times. The 2 s slider at 30 fps gives 000000 through 000059. Frame 30 samples 1000 ms. |
| Media | Passed locally | The center rectangle spans x 300–339, y 160–199 over transparent pixels. Audio tests cover silence, gain clipping, trims and fades. Decoded Opus clicks are within 2 ms of 500 and 1500 ms. A Session 13 baked bounce rendered as 45 frames in 1.5 s at 640 × 360. |
| Integrity | Passed locally | Repeat PNG captures match byte for byte. Verify manifest SHA-256 values over the final files. VP9 allows a difference below 12 per RGB channel at the sampled center pixel. |
| Failure | Partial | Rejected insufficient space at preflight, unknown IDs, invalid WAV and unsupported formats. Cancellation after at least 25 frames left only the prior completed directory. Full disk mid-write was not simulated. |
| Portability | Partial | Default tools remain available without an encoder. PNG requires Chromium for MCP. VP9 with Opus was verified on macOS only. Windows and Linux need the same codec test with a local FFmpeg and sibling ffprobe. MP4 and GIF remain disabled. |

## Reproduce from the repository root

```sh
pnpm exec turbo run lint check-types --filter=@motion-studio/core --filter=@motion-studio/exporters --filter=@motion-studio/editor --filter=@motion-studio/mcp --filter=@motion-studio/e2e
pnpm exec turbo run test --filter=@motion-studio/core --filter=@motion-studio/exporters --filter=@motion-studio/editor --filter=@motion-studio/mcp
MOTION_STUDIO_INSPECT=1 MOTION_STUDIO_FFMPEG="$(command -v ffmpeg)" pnpm --filter @motion-studio/mcp exec vitest run src/media-jobs --maxWorkers=1
E2E_MATRIX=pairwise pnpm --filter @motion-studio/e2e test:e2e specs/media-production.spec.ts specs/inspection.spec.ts specs/offline.spec.ts
pnpm exec turbo run test:packages --filter=@motion-studio/package-tests
```

The exporter declaration report adds the media functions and their dependent types. Named exports preserve the single ESM file. No changes to core or engine declarations are expected.

No Session 13 import or schema migration is required. To verify rollback, restart the server without MOTION_STUDIO_MEDIA, confirm the default tool list and reopen the original project. The optional sidecar remains in the output folder. Reopening the project does not restore export settings.

## Local run notes

Core passed 192 tests and editor passed 97. Default MCP passed 60 with four optional tests skipped. The focused media jobs run with local codecs passed three tests. The installed packages passed all 37 checks, including TypeScript 6 and 7 and the single-file tarball check. Chromium passed all eight enabled browser scenarios in one worker using the prebuilt fixtures and the Vite development server. Firefox and WebKit were skipped. A separate 300 ms editor render with the baked WebM as a muted background produced nine frames.

On this busy host the first run exceeded several timeouts. The package retry used Vitest with one worker and 360000 ms test and hook limits. The default MCP retry used one worker and a 60000 ms test limit. These command-line options do not change repository defaults.
