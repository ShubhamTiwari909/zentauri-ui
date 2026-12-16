import { sequenceDuration, type Playback } from "@motion-studio/core";
import type { WaapiAnimationPlan, WaapiKeyframe } from "../waapi/plan";

// Mirror the segment leaving the previous key. WAAPI easing belongs to its left endpoint.
function mirror(css: string) {
  if (css === "linear") return css;
  const values = css
    .slice(css.indexOf("(") + 1, -1)
    .split(",")
    .map(Number)
    .reverse()
    .map((x) => 1 - x);
  if (css.startsWith("linear(")) return "linear(" + values.join(", ") + ")";
  const [y1, x1, y2, x2] = values;
  return "cubic-bezier(" + [x1, y1, x2, y2].join(", ") + ")";
}

export function repeatAnimation(a: WaapiAnimationPlan, d: number, p: Playback) {
  const duration = sequenceDuration(d, p);
  const first = a.keyframes[0]!,
    last = a.keyframes.at(-1)!;
  const pass = a.keyframes.map((k) => ({ ...k, at: Math.min(d, a.delay + k.offset * a.duration) }));
  if (a.delay > 0) pass.unshift({ ...first, at: 0, easing: "linear" });
  if (pass.at(-1)!.at < d) pass.push({ ...last, at: d });
  const keyframes: WaapiKeyframe[] = [];
  for (let i = 0; i < p.plays; i++) {
    const start = i * (d + p.gapMs);
    const reverse = p.direction === "alternate" && i % 2 === 1;
    // Equal offsets encode an instantaneous restart. Hold the previous endpoint through gaps.
    if (i && p.gapMs)
      keyframes.push({ ...keyframes.at(-1)!, offset: start / duration, easing: "linear" });
    for (let j = 0; j < pass.length; j++) {
      const index = reverse ? pass.length - 1 - j : j;
      const k = pass[index]!;
      keyframes.push({
        offset: (start + (reverse ? d - k.at : k.at)) / duration,
        value: k.value,
        easing: reverse ? mirror(pass[index - 1]?.easing ?? "linear") : k.easing,
      });
    }
  }
  return { ...a, delay: 0, duration, keyframes };
}
