import type { SceneMetrics } from "@motion-studio/exporters";

// Playwright serializes these functions into an offline page. Keep them self contained.
export async function ready() {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images, (img) => img.decode().catch(() => undefined)));
  const animations = document.getAnimations();
  await Promise.all(animations.map((a) => a.ready));
  for (const a of animations) a.pause();
  await Promise.all(animations.map((a) => a.ready));
}

export function seek({
  time,
  values,
  vars,
  fonts,
}: {
  time: number | null;
  values: [string, Record<string, string | number>][] | null;
  vars: Record<string, string>;
  fonts: string[];
}): SceneMetrics {
  if (time !== null) for (const a of document.getAnimations()) a.currentTime = time;
  const samples = new Map(values);
  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-ms-id]"));
  for (const node of nodes) {
    const v = samples.get(node.dataset.msId!);
    if (!v) continue;
    if (["x", "y", "rotate", "scale"].some((k) => k in v))
      node.style.transform =
        "translate(" +
        (v.x ?? 0) +
        "px," +
        (v.y ?? 0) +
        "px) rotate(" +
        (v.rotate ?? 0) +
        "deg) scale(" +
        (v.scale ?? 1) +
        ")";
    for (const [key, value] of Object.entries(v)) {
      if (vars[key]) node.style.setProperty(vars[key]!, String(value));
      if (key === "opacity") node.style.opacity = String(value);
      if (key === "backgroundColor") node.style.backgroundColor = String(value);
      if (key === "shape") node.querySelector("path")?.setAttribute("d", String(value));
    }
  }
  const rect = (el: Element) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  };
  return {
    stage: rect(document.querySelector("[data-ms-stage]")!),
    layers: nodes.map((node) => {
      const style = getComputedStyle(node);
      const id = node.dataset.msId!;
      let opacity = Number(style.opacity);
      for (let p = node.parentElement; p; p = p.parentElement)
        opacity *= Number(getComputedStyle(p).opacity);
      return {
        ...rect(node),
        id,
        parent: node.parentElement?.closest<HTMLElement>("[data-ms-id]")?.dataset.msId ?? null,
        opacity,
        clips: style.overflow !== "visible",
        missing: (node instanceof HTMLImageElement && !node.naturalWidth) || fonts.includes(id),
      };
    }),
  };
}

export async function compare({
  a,
  b,
  width,
  height,
}: {
  a: string;
  b: string;
  width: number;
  height: number;
}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const pixels = async (png: string) => {
    const image = new Image();
    image.src = "data:image/png;base64," + png;
    await image.decode();
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, width, height);
  };
  const ref = await pixels(a),
    actual = await pixels(b);
  let changedPixels = 0;
  for (let i = 0; i < actual.data.length; i += 4) {
    let changed = false;
    for (let j = i; j < i + 4; j++)
      if (Math.abs(actual.data[j]! - ref.data[j]!) > 12) changed = true;
    if (changed) changedPixels++;
    actual.data[i] = 255;
    actual.data[i + 1] = 0;
    actual.data[i + 2] = 80;
    actual.data[i + 3] = changed ? 255 : 0;
  }
  ctx.putImageData(actual, 0, 0);
  return { changedPixels, diff: canvas.toDataURL().split(",")[1]! };
}

export async function sheet(frames: { png: string; width: number; time: number }[]) {
  const columns = Math.ceil(Math.sqrt(frames.length)),
    rows = Math.ceil(frames.length / columns);
  const size = Math.floor(1920 / Math.max(columns, rows, 3));
  const canvas = document.createElement("canvas");
  canvas.width = size * columns;
  canvas.height = size * rows;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#20212a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = "16px system-ui";
  ctx.fillStyle = "white";
  for (const [i, frame] of frames.entries()) {
    const x = (i % columns) * size,
      y = Math.floor(i / columns) * size;
    const image = new Image();
    image.src = "data:image/png;base64," + frame.png;
    await image.decode();
    const ratio = Math.min((size - 12) / image.width, (size - 36) / image.height);
    ctx.fillText(frame.width + " px   ·   " + frame.time + " ms", x + 8, y + 22);
    ctx.drawImage(
      image,
      x + (size - image.width * ratio) / 2,
      y + 30,
      image.width * ratio,
      image.height * ratio,
    );
  }
  return canvas.toDataURL().split(",")[1]!;
}
