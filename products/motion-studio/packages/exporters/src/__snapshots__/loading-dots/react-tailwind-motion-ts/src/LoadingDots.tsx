import { useAnimate } from "motion/react";
import { useEffect } from "react";

// Blend colours in sRGB, as the editor previews them. Motion's default blends in linear light.
function mixSrgb(from: string, to: string) {
  const parse = (color: string): number[] => {
    if (color.startsWith("#")) {
      const hex =
        color.length === 4
          ? [...color.slice(1)].map((d) => d + d).join("")
          : color.slice(1);
      const at = (i: number) => parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      return [at(0), at(1), at(2), hex.length === 8 ? at(3) / 255 : 1];
    }
    const [r = 0, g = 0, b = 0, a = 1] = color.match(/[\d.]+/g)!.map(Number);
    return [r, g, b, a];
  };
  const a = parse(from);
  const b = parse(to);
  return (p: number) => {
    const [r, g, bl, al] = a.map((value, i) => value + (b[i] - value) * p);
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)}, ${al})`;
  };
}

export default function LoadingDots() {
  const [scope, animate] = useAnimate();

  useEffect(() => {
    const el = (id: string) => `[data-ms-id="${id}"]`;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // useAnimate scopes selectors to this component.
    const timeline = animate([
      [
        el("dot-1"),
        { y: [0, -40, 0] },
        {
          at: 0,
          duration: 0.6,
          times: [0, 0.5, 1],
          ease: [
            [0, 0, 0.58, 1],
            [0.42, 0, 1, 1],
          ],
        },
      ],
      [
        el("dot-2"),
        { y: [0, 0, -40, 0] },
        {
          at: 0,
          duration: 0.75,
          times: [0, 0.2, 0.6, 1],
          ease: ["linear", [0, 0, 0.58, 1], [0.42, 0, 1, 1]],
        },
      ],
      [
        el("dot-3"),
        { y: [0, 0, -40, 0] },
        {
          at: 0,
          duration: 0.9,
          times: [0, 0.333333, 0.666667, 1],
          ease: ["linear", [0, 0, 0.58, 1], [0.42, 0, 1, 1]],
        },
      ],
      [
        el("dot-2"),
        { backgroundColor: ["#7c8cff", "#7c8cff", "#ff7ab6", "#7c8cff"] },
        {
          at: 0,
          duration: 0.75,
          times: [0, 0.2, 0.6, 1],
          ease: ["linear", [0.42, 0, 0.58, 1], [0.42, 0, 0.58, 1]],
          mixer: mixSrgb,
        },
      ],
      [
        el("dot-3"),
        { scale: [1, 1, 1.25, 1] },
        {
          at: 0,
          duration: 0.9,
          times: [0, 0.333333, 0.666667, 1],
          ease: ["linear", [0, 0, 0.58, 1], [0.42, 0, 1, 1]],
        },
      ],
      [
        el("label"),
        { opacity: [0.4, 1, 0.4] },
        {
          at: 0,
          duration: 1.2,
          times: [0, 0.5, 1],
          ease: [
            [0.42, 0, 0.58, 1],
            [0.42, 0, 0.58, 1],
          ],
        },
      ],
    ]);

    // Respect reduced motion: show the finished state without animating.
    if (reduced) timeline.complete();
    return () => timeline.stop();
  }, [animate]);

  return (
    <section
      ref={scope}
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="loading-dots"
      aria-label="Loading dots"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#10131a]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[612px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%] [transform:translate(0,0)]"
        data-ms-id="dot-1"
        aria-hidden="true"
      />
      <div
        className="absolute left-[696px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%] [transform:translate(0,0)]"
        data-ms-id="dot-2"
        aria-hidden="true"
      />
      <div
        className="absolute left-[780px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%] [transform:translate(0,0)_scale(1)]"
        data-ms-id="dot-3"
        aria-hidden="true"
      />
      <p
        className="absolute left-[668px] top-[520px] w-[104px] h-[32px] box-border m-0 max-w-none text-[#c9cdd8] [font-family:ui-sans-serif,system-ui,sans-serif] text-[24px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-[0.4]"
        data-ms-id="label"
      >
        Loading
      </p>
    </section>
  );
}
