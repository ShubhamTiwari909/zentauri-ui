import { z } from "zod";
import type { Project, MotionElement } from "../schema";
import { sampleProject } from "../sample";
import { chain, scale, rotate, move, perspective, corners, identity } from "./matrix";
export { corners, localPoint, projectPoint, type DepthMatrix } from "./matrix";

const axis = z.number().min(-360).max(360);
const distance = z.number().min(-4000).max(4000);
const pose = z.strictObject({
  translateZ: distance.default(0),
  rotateX: axis.default(0),
  rotateY: axis.default(0),
});
const lens = z.strictObject({
  panX: distance.default(0),
  panY: distance.default(0),
  dolly: distance.default(0),
  zoom: z.number().min(0.1).max(5).default(1),
});
const unit = z.number().min(0).max(1);
export const DepthSchema = z.strictObject({
  version: z.literal(1),
  durationMs: z.number().int().min(0).max(5000).default(0),
  camera: lens
    .extend({
      perspectivePx: z.number().min(100).max(10000).default(800),
      origin: z.tuple([unit, unit]).default([0.5, 0.5]),
      to: lens.partial().optional(),
    })
    .prefault({}),
  layers: z
    .array(
      pose.extend({
        id: z.string().regex(/^[a-z][a-z0-9-]*$/),
        tiltDeg: z.number().min(0).max(12).optional(),
        backface: z.enum(["visible", "hidden"]).default("visible"),
        to: pose.partial().optional(),
      }),
    )
    .max(100),
});
export type DepthScene = z.output<typeof DepthSchema>;
export type DepthLayer = DepthScene["layers"][number];
const mix = (a: number, b: number | undefined, t: number) => a + ((b ?? a) - a) * t;
const progress = (scene: DepthScene, time: number) =>
  scene.durationMs ? Math.max(0, Math.min(1, time / scene.durationMs)) : 0;
export function depthPose(scene: DepthScene, id: string, time: number) {
  const layer = scene.layers.find((l) => l.id === id);
  const t = progress(scene, time);
  const translateZ = mix(layer?.translateZ ?? 0, layer?.to?.translateZ, t),
    rotateX = mix(layer?.rotateX ?? 0, layer?.to?.rotateX, t),
    rotateY = mix(layer?.rotateY ?? 0, layer?.to?.rotateY, t);
  const hidden =
    layer?.backface === "hidden" &&
    Math.cos((rotateY * Math.PI) / 180) * Math.cos((rotateX * Math.PI) / 180) <= 1e-9;
  return {
    translateZ,
    rotateX,
    rotateY,
    hidden,
    transform:
      "translateZ(" + translateZ + "px) rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg)",
  };
}
export function cameraPose(scene: DepthScene, time: number) {
  const c = scene.camera,
    t = progress(scene, time);
  const panX = mix(c.panX, c.to?.panX, t),
    panY = mix(c.panY, c.to?.panY, t),
    dolly = mix(c.dolly, c.to?.dolly, t),
    zoom = mix(c.zoom, c.to?.zoom, t);
  return {
    panX,
    panY,
    dolly,
    zoom,
    transformOrigin: c.origin.map((n) => n * 100 + "%").join(" "),
    transform:
      "perspective(" +
      c.perspectivePx +
      "px) scale3d(" +
      zoom +
      "," +
      zoom +
      ",1) translate3d(" +
      -panX +
      "px," +
      -panY +
      "px," +
      dolly +
      "px)",
  };
}
export function projectDepth(project: Project, time: number) {
  const scene = project.depth;
  if (!scene) throw Error("Enable depth before projecting.");
  const c = scene.camera,
    { panX, panY, dolly, zoom } = cameraPose(scene, time);
  const x = c.origin[0] * project.project.width,
    y = c.origin[1] * project.project.height;
  const view = chain(
    move(x, y),
    perspective(c.perspectivePx),
    scale(zoom),
    move(-x - panX, -y - panY, dolly),
  );
  const values = sampleProject(project, time);
  const layers = new Map(project.elements.map((e) => [e.id, e]));
  const cache = new Map<string, number[]>();
  function world(el: MotionElement): number[] {
    const saved = cache.get(el.id);
    if (saved) return saved;
    const f = el.frame,
      u = f.width / 2,
      v = f.height / 2,
      s = values.get(el.id);
    const p = depthPose(scene!, el.id, time);
    const parent = el.parentId ? layers.get(el.parentId) : undefined;
    const matrix = chain(
      parent ? world(parent) : identity(),
      move(f.x + u + Number(s?.x ?? 0), f.y + v + Number(s?.y ?? 0)),
      rotate("z", (f.rotation ?? 0) + Number(s?.rotate ?? 0)),
      scale(Number(s?.scale ?? 1)),
      move(0, 0, p.translateZ),
      rotate("x", p.rotateX),
      rotate("y", p.rotateY),
      move(-u, -v),
    );
    cache.set(el.id, matrix);
    return matrix;
  }
  return project.elements.map((el) => {
    const matrix = chain(view, world(el)),
      points = corners(matrix, el.frame.width, el.frame.height);
    return {
      id: el.id,
      matrix,
      points,
      planeDistance: Math.min(...points.map((p) => p.w * c.perspectivePx)),
      hidden: depthPose(scene, el.id, time).hidden,
    };
  });
}

// A conservative envelope covers every instant of a linear tilt, including between samples.
// For a nested layer, enclose its center and transformed radius in its parent's local space.
export function depthIssues(doc: Project) {
  const scene = doc.depth;
  const issues: { id: string; message: string }[] = [];
  if (!scene) return issues;
  const fail = (id: string, message: string) => issues.push({ id, message });
  const ids = new Map(doc.elements.map((e) => [e.id, e]));
  const layers = new Map(scene.layers.map((l) => [l.id, l]));
  if (layers.size !== scene.layers.length) fail("layers", "Use only one depth pose per layer.");
  if (!scene.durationMs && (scene.camera.to || scene.layers.some((l) => l.to)))
    fail("durationMs", "Give animated depth a positive duration.");
  const magnification = new Map<string, number>();
  const travel = new Map<string, number>();
  for (const t of doc.timelines) {
    if (t.trigger.type !== "load" || t.playback)
      fail(t.id, "Use single-pass load tracks with depth.");
    for (const k of t.tracks) {
      if (
        k.stagger ||
        !["x", "y", "rotate", "opacity", "scale", "backgroundColor"].includes(k.property)
      )
        fail(
          k.id,
          `Depth supports direct 2D transforms, opacity and background color only; "${k.id}" animates ${k.property}${k.stagger ? " with stagger" : ""} on "${k.target}".`,
        );
      const target = ids.get(k.target);
      if (k.property === "scale")
        magnification.set(
          k.target,
          k.keyframes.reduce((max, f) => Math.max(max, Number(f.v)), 1),
        );
      if (target?.type === "group" && k.property === "opacity")
        fail(k.id, "Group opacity flattens depth. Animate individual faces.");
      if (
        k.property === "scale" &&
        (target?.type === "group" ||
          k.keyframes.some((f) => Number(f.v) <= 0 || (f.ease && f.ease !== "linear")))
      )
        fail(k.id, "Use positive linear scale on individual faces only.");
      if (target?.parentId && (k.property === "x" || k.property === "y")) {
        if (k.keyframes.some((f) => f.ease && f.ease !== "linear"))
          fail(k.id, "Use linear local offsets under 3D parents.");
        travel.set(
          k.target,
          (travel.get(k.target) ?? 0) +
            k.keyframes.reduce((n, f) => Math.max(n, Math.abs(Number(f.v))), 0),
        );
      }
    }
  }
  for (const l of scene.layers) {
    const el = ids.get(l.id);
    if (!el) fail(l.id, "Choose an existing layer.");
    if (l.tiltDeg && (el?.behavior?.preset !== "magnetic" || !el.behavior.maxTravelPx))
      fail(l.id, "Choose Magnetic with positive travel before adding pointer tilt.");
    if (
      l.backface === "hidden" &&
      (el?.parentId || el?.type === "group" || l.rotateX || l.to?.rotateX)
    )
      fail(l.id, "Use hidden backfaces on top-level Y flips only.");
  }
  const cam = scene.camera;
  const near = cam.perspectivePx * 0.95 - Math.max(cam.dolly, cam.to?.dolly ?? cam.dolly);
  for (const el of doc.elements) {
    if (el.type === "group") {
      const s = el.style;
      if ((s.opacity ?? 1) !== 1 || s.effects || s.filter || s.backdropBlur || s.blendMode)
        fail(el.id, "Move flattening effects from groups to leaf layers.");
    }
    let current: MotionElement | undefined = el;
    let radius = Math.hypot(el.frame.width, el.frame.height) / 2,
      z = 0;
    const seen = new Set<string>();
    while (current) {
      if (seen.has(current.id) || seen.size > 64) {
        fail(el.id, "Invalid or excessively deep depth hierarchy.");
        break;
      }
      seen.add(current.id);
      const l = layers.get(current.id);
      const tilted = l && (l.rotateX || l.rotateY || l.to?.rotateX || l.to?.rotateY);
      if (tilted) z = radius;
      z += Math.max(l?.translateZ ?? 0, l?.to?.translateZ ?? l?.translateZ ?? 0);
      const parent: MotionElement | undefined = current.parentId
        ? ids.get(current.parentId)
        : undefined;
      if (parent) {
        const f = current.frame;
        radius *= magnification.get(current.id) ?? 1;
        radius +=
          Math.hypot(
            f.x + f.width / 2 - parent.frame.width / 2,
            f.y + f.height / 2 - parent.frame.height / 2,
          ) +
          (travel.get(current.id) ?? 0) +
          Math.max(Math.abs(l?.translateZ ?? 0), Math.abs(l?.to?.translateZ ?? 0));
      }
      current = parent;
    }
    if (z >= near)
      fail(el.id, "Unsafe camera plane. Reduce depth or dolly, or increase perspective.");
  }
  return issues;
}
