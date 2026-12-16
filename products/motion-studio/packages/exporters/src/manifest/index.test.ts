import { expect, it } from "vitest";
import { loadProject, ProjectSchema, planOperations } from "@motion-studio/core";
import { productCard } from "@motion-studio/fixtures";
import {
  artifactDigest,
  createDelivery,
  MANIFEST,
  referenceFrames,
  type ExportOptions,
} from "../index";
import resolved from "../../../fixtures/src/catalog/card-reveal/resolved.json" with { type: "json" };
const vanilla: ExportOptions = {
  framework: "vanilla",
  styling: "css",
  language: "js",
  engine: "waapi",
};
const source = ProjectSchema.parse(resolved);
it("binds the R3 fixture with stable hashes over final files", async () => {
  const delivery = await createDelivery(source, vanilla, "binding");
  const repeat = await createDelivery(source, vanilla, "binding");
  expect(repeat.manifest).toEqual(delivery.manifest);
  const { artifactDigest: digest, ...metadata } = delivery.manifest;
  expect(await artifactDigest(metadata)).toBe(digest);
  const content = delivery.files.find((f) => f.path === "attach-motion.js")!.contents;
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
  expect(delivery.manifest.files[0]!.sha256).toBe(
    Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, "0")).join(""),
  );
  expect(metadata.slots.map((slot) => slot.name)).toEqual(["one", "two", "three"]);
  expect(referenceFrames(source, delivery.manifest, false).frames.map((f) => f.time)).toEqual(
    expect.arrayContaining([0, 80, 160, 380, 760]),
  );
  expect(delivery.files.at(-1)!.path).toBe(MANIFEST);
});
it("uses the same runtime for React and Vanilla and rejects unsupported targets", async () => {
  const react = await createDelivery(
    source,
    { ...vanilla, framework: "react", language: "ts" },
    "binding",
  );
  expect(react.files[0]).toEqual((await createDelivery(source, vanilla, "binding")).files[0]);
  expect(react.manifest.install).toEqual([expect.stringMatching(/^react@\d/)]);
  expect(react.main).toBe("use-motion.ts");
  await expect(createDelivery(source, { ...vanilla, engine: "gsap" }, "binding")).rejects.toThrow(
    /WAAPI/,
  );
  await expect(createDelivery(source, vanilla, "binding", { noScript: true })).rejects.toThrow(
    /JavaScript/,
  );
  const changed = ProjectSchema.parse(source);
  changed.timelines[0]!.trigger = { type: "hover", target: "one" };
  await expect(createDelivery(changed, vanilla, "binding")).rejects.toThrow(/load/);
  changed.timelines[0]!.trigger = { type: "load" };
  changed.timelines[0]!.tracks[0]!.property = "rotate";
  await expect(createDelivery(changed, vanilla, "binding")).rejects.toThrow(/rotate/);
});
it("keeps markup and image assets but leaves package files with the host", async () => {
  const loaded = loadProject(productCard);
  if (!loaded.ok) throw loaded.error;
  for (const target of [
    vanilla,
    { ...vanilla, framework: "react" as const, language: "ts" as const },
  ]) {
    const { manifest, files } = await createDelivery(
      loaded.project,
      { ...target, images: "separate" },
      "component",
      { acceptApproximation: true },
    );
    expect(manifest.assets.length).toBeGreaterThan(0);
    expect(manifest.css.length).toBeGreaterThan(0);
    expect(files.some((f) => f.path === "package.json")).toBe(false);
    expect(files.some((f) => f.path === manifest.entry)).toBe(true);
    if (target.framework === "vanilla")
      expect(files.find((f) => f.path === "motion-fragment.html")!.contents).toContain(
        "data-ms-stage",
      );
  }
});

it("blocks unsupported repeat adapters before emitting delivery files", async () => {
  const project = ProjectSchema.parse(source);
  project.timelines[0]!.playback = { plays: 3, direction: "alternate", gapMs: 100 };
  for (const engine of ["motion", "gsap", "keyframes"] as const) {
    await expect(createDelivery(project, { ...vanilla, engine }, "component")).rejects.toThrow(
      /Web Animations/,
    );
  }
  const { manifest } = await createDelivery(project, vanilla, "binding");
  expect(referenceFrames(project, manifest, false).duration).toBe(2480);
  project.timelines[0]!.playback.plays = 10;
  await expect(createDelivery(project, vanilla, "component")).rejects.toThrow(/ends hidden/);
  project.timelines[0]!.playback.plays = 11;
  await expect(createDelivery(project, vanilla, "component")).rejects.toThrow(/pause/);
});
it("isolates each repeated clock, explains empty bindings and rejects out-of-pass markers", async () => {
  const project = ProjectSchema.parse(source);
  const intro = project.timelines[0]!;
  project.timelines = intro.tracks
    .filter((t) => t.property === "opacity")
    .map((track, i) => ({
      ...intro,
      id: "test-" + i,
      tracks: [
        {
          ...track,
          keyframes: [
            { t: 0, v: 0 },
            { t: 200 + i * 187, v: 1 },
          ],
        },
      ],
      playback: { plays: 3, gapMs: 3, direction: "normal" as const },
    }));
  const { manifest } = await createDelivery(project, vanilla, "binding");
  const { frames } = referenceFrames(project, manifest, false);
  expect(frames.length).toBeLessThanOrEqual(96);
  expect(frames.some((f) => f.time === 203)).toBe(true);
  expect(() => referenceFrames({ ...project, timelines: [] }, manifest, false)).toThrow(
    /No animated tracks/,
  );
  project.timelines[0]!.markers.push({ id: "late", label: "Late", t: 210 });
  await expect(createDelivery(project, vanilla, "binding")).rejects.toThrow(/markers/);
});
it("allows reading an older hidden pulse but blocks new hidden alternate delivery", async () => {
  const project = ProjectSchema.parse(source);
  const timeline = project.timelines[0]!;
  const fade = timeline.tracks.find((t) => t.property === "opacity")!;
  timeline.tracks = [
    {
      ...fade,
      keyframes: [
        { t: 0, v: 0 },
        { t: 300, v: 1 },
        { t: 600, v: 0 },
      ],
    },
  ];
  const playback = { plays: 2, direction: "alternate" as const, gapMs: 0 };
  expect(
    planOperations(project, [{ op: "setPlayback", timelineId: timeline.id, playback }]),
  ).toMatchObject({ ok: false });
  timeline.playback = playback;
  expect(ProjectSchema.safeParse(project).success).toBe(true);
  await expect(createDelivery(project, vanilla, "binding")).rejects.toThrow(/ends hidden/);
});
