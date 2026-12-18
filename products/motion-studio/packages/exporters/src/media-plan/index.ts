import {
  sampleProject,
  resolveForPlayback,
  withoutHidden,
  FILTER_VARS,
  EFFECT_VARS,
  staggerChildren,
  type Project,
} from "@motion-studio/core";
import { referencePage } from "../visual";
export type MediaPlan = {
  version: 1;
  rangeMs: [number, number];
  fps: { num: number; den: number };
  width: number;
  height: number;
  format: "png-sequence" | "webm" | "mp4" | "gif";
  alpha: boolean;
};
export function mediaClock(plan: MediaPlan) {
  const {
    rangeMs: [start, end],
    fps: { num, den },
    width,
    height,
    format,
  } = plan;
  if (
    plan.version !== 1 ||
    ![start, end, num, den, width, height].every(Number.isSafeInteger) ||
    start < 0 ||
    end > 86400000 ||
    end <= start ||
    end - start > 30000 ||
    num < den ||
    den < 1 ||
    den > 100000 ||
    num > 60 * den ||
    Math.min(width, height) < 16 ||
    Math.max(width, height) > 1920 ||
    Math.min(width, height) > 1080
  )
    throw Error(
      "Use a positive range up to 30 seconds, 1–60 fps and at most 1920 × 1080 or portrait.",
    );
  if (!["png-sequence", "webm"].includes(format))
    throw Error("Unsupported format. Choose PNG or WebM.");
  if (format === "webm" && (plan.alpha || width % 2 || height % 2))
    throw Error("WebM requires even dimensions and an opaque background.");
  const count = Number(
    (BigInt(end - start) * BigInt(num) + BigInt(1000 * den - 1)) / BigInt(1000 * den),
  );
  const pixels = count * width * height;
  if (pixels > 150000000) {
    const fits = Math.floor(150000000 / (width * height));
    throw Error(
      `Reduce dimensions, duration or fps to stay within 150 million pixels: ${width} × ${height} × ${count} frames is ${Math.ceil(pixels / 1e6)} million, and this size allows at most ${fits} frames.`,
    );
  }
  return {
    count,
    pixels,
    estimatedBytes: pixels * 5 + count * 8192,
    time(i: number) {
      if (!Number.isInteger(i) || i < 0 || i >= count) throw RangeError("Frame outside range.");
      return start + (1000 * i * den) / num;
    },
  };
}
export const frameName = (i: number) => String(i).padStart(6, "0") + ".png";
export function mediaSource(project: Project) {
  const visible = withoutHidden(project).project;
  const triggered = visible.timelines.filter((t) => t.trigger.type !== "load").map((t) => t.id);
  const controls = visible.elements.filter((e) => e.behavior).map((e) => e.id);
  if (project.depth || triggered.length || controls.length)
    throw Error(
      "Bake interactions and remove depth before media export. Media renders one fixed load timeline, so " +
        [
          project.depth && "remove depth with setDepth null",
          triggered.length &&
            `replace the ${triggered.join(", ")} trigger timelines with load timelines`,
          controls.length &&
            `remove the behavior from ${controls.join(", ")} with setBehavior null`,
        ]
          .filter(Boolean)
          .join("; ") +
        ". Do this on a copy to keep the original.",
    );
  if (
    visible.elements.length > 256 ||
    visible.timelines.length > 32 ||
    JSON.stringify(project).length > 2 ** 20 ||
    Math.max(project.project.width, project.project.height) > 4096
  )
    throw Error(
      "Media supports up to 256 layers, 32 timelines, 4096 px source sides and 1 MiB inputs.",
    );
  let keys = 0;
  for (const t of visible.timelines)
    for (const k of t.tracks) {
      keys += k.keyframes.length * (k.stagger ? staggerChildren(visible, k.target).length : 1);
      if (keys > 50000) throw Error("Too many expanded keys.");
    }
  for (const e of visible.elements)
    if (e.type === "image" && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(e.src))
      throw Error("Embed local PNG, JPEG or WebP for " + e.id);
  const resolved = resolveForPlayback(visible);
  const { html, css } = referencePage(resolved);
  const { width, height } = project.project;
  const vars: Record<string, string> = { ...FILTER_VARS, ...EFFECT_VARS, draw: "--ms-draw" };
  return (time: number) => ({
    html: html.split("<body>")[1]!,
    css,
    width,
    height,
    vars,
    values: Array.from(sampleProject(resolved, time)),
  });
}
export type MediaFrame = {
  plan: MediaPlan;
  layers: { source: ReturnType<ReturnType<typeof mediaSource>>; opacity: number }[];
  caption?: string;
  video?: string;
};
// Self-contained for the same local Chromium rasterizer in the editor and CLI.
export async function rasterFrame({ plan, layers, caption, video }: MediaFrame) {
  const { width, height } = plan;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (!plan.alpha) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
  }
  async function decode(src: string) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }
  await document.fonts.ready;
  if (video) {
    if (!video.startsWith("data:image/png;base64,")) throw Error("Expected local video pixels.");
    ctx.drawImage(await decode(video), 0, 0, width, height);
  }
  const blend = document.createElement("canvas");
  blend.width = width;
  blend.height = height;
  const paint = blend.getContext("2d")!;
  paint.globalCompositeOperation = "lighter";
  for (const { source, opacity } of layers) {
    const template = document.createElement("template");
    template.innerHTML = source.html;
    const root = template.content.querySelector<HTMLElement>("[data-ms-stage]")!;
    const style = document.createElement("style");
    style.textContent = source.css;
    root.prepend(style);
    const values = new Map(source.values);
    for (const el of root.querySelectorAll<HTMLElement>("[data-ms-id]")) {
      const v = values.get(el.dataset.msId!);
      if (!v) continue;
      if (["x", "y", "rotate", "scale"].some((k) => k in v))
        el.style.transform =
          "translate(" +
          (v.x ?? 0) +
          "px," +
          (v.y ?? 0) +
          "px) rotate(" +
          (v.rotate ?? 0) +
          "deg) scale(" +
          (v.scale ?? 1) +
          ")";
      for (const [k, val] of Object.entries(v)) {
        if (source.vars[k]) el.style.setProperty(source.vars[k]!, String(val));
        if (k === "opacity") el.style.opacity = String(val);
        if (k === "backgroundColor") el.style.backgroundColor = String(val);
        if (k === "shape") el.querySelector("path")?.setAttribute("d", String(val));
      }
    }
    for (const image of root.querySelectorAll("img")) {
      const decoded = await decode(image.src);
      if (decoded.naturalWidth * decoded.naturalHeight > 16000000) throw Error("Image too large.");
    }
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="0 0 ' +
      source.width +
      " " +
      source.height +
      '" preserveAspectRatio="xMidYMid slice"><foreignObject width="100%" height="100%">' +
      new XMLSerializer().serializeToString(root) +
      "</foreignObject></svg>";
    const img = await decode("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
    paint.globalAlpha =
      layers.length === 2 && source === layers[0]!.source ? 1 - layers[1]!.opacity : opacity;
    paint.drawImage(img, 0, 0);
  }
  ctx.drawImage(blend, 0, 0);
  if (caption) {
    const size = Math.max(12, Math.round(height / 16));
    ctx.fillStyle = "#000c";
    ctx.fillRect(0, height - size * 2, width, size * 2);
    ctx.fillStyle = "white";
    ctx.font = size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(caption, width / 2, height - size * 0.65, width * 0.94);
  }
  return canvas.toDataURL("image/png").split(",")[1]!;
}

export * from "./audio";
export * from "./timeline";
export * from "./archive";
