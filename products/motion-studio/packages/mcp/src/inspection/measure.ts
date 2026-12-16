import type { referenceFrames } from "@motion-studio/exporters";

// Serialized by Playwright. Keep this function self-contained and pass only bounded numeric samples.
export async function measure({
  frames,
  wrappers,
  reduced,
  moduleUrl,
  durations,
}: ReturnType<typeof referenceFrames> & { reduced: boolean; moduleUrl: string }) {
  const nodes = new Map<string, HTMLButtonElement>();
  for (const { name, width, height } of wrappers) {
    const button = document.createElement("button");
    button.textContent = name;
    button.style.cssText =
      "display:block;box-sizing:border-box;margin:0 0 12px;border:0;border-radius:8px;background:#2457bd;color:white;font:14px Arial,sans-serif;width:" +
      width +
      "px;height:" +
      height +
      "px";
    document.body.append(button);
    nodes.set(name, button);
  }
  await document.fonts.ready;
  const baseline = new Map([...nodes].map(([name, node]) => [name, node.getBoundingClientRect()]));

  const { attachMotion } = await import(/* @vite-ignore */ moduleUrl);
  const handle = attachMotion(Object.fromEntries(nodes));
  const animations = document.getAnimations();
  if (!animations.length) throw Error("No animations were mounted.");
  await Promise.all(animations.map((a) => a.ready));
  const start = document.timeline.currentTime;
  const initial = animations.map((a) => Number(a.currentTime));
  await new Promise((resolve) => setTimeout(resolve, 80));
  const elapsed = Number(document.timeline.currentTime) - Number(start);
  const timing = animations.map((a) => ({
    duration: Number(a.effect!.getTiming().duration),
    current: Number(a.currentTime),
    rate: a.playbackRate,
    state: a.playState,
  }));
  const clockOk =
    timing.length === durations.length &&
    timing
      .map((t) => t.duration)
      .sort((a, b) => a - b)
      .every((d, i) => d === durations[i]) &&
    timing.every((t, i) =>
      reduced
        ? t.state === "finished"
        : t.rate === 1 &&
          t.current > 0 &&
          (t.state === "finished" || t.current > initial[i]!) &&
          Math.abs(t.current - Math.min(t.duration, initial[i]! + elapsed)) < 48,
    );
  const seek = (ms: number) => {
    for (const a of animations) {
      a.pause();
      a.currentTime = reduced ? Number(a.effect!.getTiming().duration) : ms;
    }
  };
  const control = window as unknown as { seek: (ms: number) => void; dispose: () => void };
  control.seek = seek;
  control.dispose = handle.destroy;
  const samples = frames.map(({ time, values }) => {
    seek(time);
    return {
      time,
      values: values.map((value) => {
        const { slot, property } = value;
        const node = nodes.get(slot)!;
        const box = node.getBoundingClientRect(),
          base = baseline.get(slot)!;
        const actual =
          property === "opacity"
            ? Number(getComputedStyle(node).opacity)
            : box[property] - base[property];
        const deviation = Math.abs(actual - value.expected);
        return {
          ...value,
          actual,
          deviation,
          clipped:
            box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight,
        };
      }),
    };
  });
  return { samples, timing, clockOk, elapsed };
}
