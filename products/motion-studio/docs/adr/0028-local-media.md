# ADR 0028: Local media exports

Media is a local delivery option. The project remains an editable v11 file. No job settings, audio bytes or filesystem references are written into it. A version 1 sidecar belongs to the exported package. Session 13 can hand off baked load tracks without a runtime dependency.

## Frame clock

A frame at index i samples startMs + 1000 × i × den / num. Compute the count using integer ceiling division of durationMs × num by 1000 × den. Exclude the range end. A poster is an independent sample at the end. Use 30000/1001 for fractional 29.97 fps.

The shared renderer resolves the visible reference scene and samples its load timelines, including repeats. Serialize each frame as an isolated SVG with a foreignObject and rasterize to a canvas of exactly the requested dimensions. The artboard covers the frame with a centered crop. Transparency preserves the scene's own backgrounds. Embedded raster images must decode. Use the same Chromium revision, OS and fonts for pixel comparisons. Platform font fallback and browser SVG support can affect results.

Unrecorded interactions, depth, remote images and external scripts are unsupported. Clock limits are 30 seconds, 60 fps, a 1920 px long edge, a 1080 px short edge and 150 million output pixels. The browser ZIP path is capped at 40 million pixels and 64 MiB of files before packing. The MCP path writes a frame at a time to private staging, checks free space and publishes a unique directory on success. Cancellation removes only that job's staging files.

## Editor walkthrough

Open `examples/media-fixtures/slider.motionstudio.json`. Select **Export → Media**. Use 640 × 360, 30 fps and 2000 ms. Accept the two proposed beat times or edit them in milliseconds. Enter these cues on separate lines.

```text
0-1000 First title
1000-2000 Second title
```

Select **Render ZIP**. Check the 60 numbered files and the manifest. Frame 000030 places the orange rectangle at x = 300 through 339. Repeat at 360 × 640 to check the crop. The poster option samples 2000 ms separately. WebVTT text is independent of burning captions into pixels.

The optional background accepts a user-picked muted WebM of at most 32 MiB and 1080p. It uses browser seeking at trim plus local frame time. Source keyframes and decoder precision can affect which source frame is shown. Keep the source file. The export stores a digest and trim, never a reusable file path. Use a separate audio track.

## Local server

The optional server supports an ordered scene list of source trims from the selected project. Each incoming fade overlaps the preceding clip. Three-way overlaps are rejected. The total after overlap must equal the output duration. Adjacent caption intervals are half-open. Supplied audio must be canonical 48 kHz mono PCM16 WAV with a 44-byte header. Mix to 48 kHz by sample index with gain, offset, symmetric fades and final hard clipping. Suggested clicks are synthetic onsets. Their confidence reflects amplitude and they require explicit acceptance.

Use the local MCP guide for setup. The operator supplies a trusted FFmpeg executable with an adjacent ffprobe. No encoder is bundled. Only opaque even-sized VP9 yuv420p WebM with optional Opus is enabled. MP4 and GIF are blocked, including GIF's centisecond timing and palette transparency. Do not infer cross-platform parity from one installation. Web output remains the default.

Disable the local tools by removing MOTION_STUDIO_MEDIA. Remove MOTION_STUDIO_FFMPEG to retain PNG jobs only. The editor needs neither. Existing projects, web bundles and completed output directories remain unchanged.
