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

export default function HeroEntrance() {
  const [scope, animate] = useAnimate();

  useEffect(() => {
    const el = (id: string) => `[data-ms-id="${id}"]`;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // useAnimate scopes selectors to this component.
    const timeline = animate([
      [
        el("orb"),
        { scale: [0.6, 1] },
        { at: 0, duration: 1.2, ease: [0.16, 1, 0.3, 1] },
      ],
      [
        el("orb"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.6, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("eyebrow"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.65,
          times: [0, 0.230769, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("headline"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.95,
          times: [0, 0.263158, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("headline"),
        { "--ms-blur": [12, 12, 0] },
        {
          at: 0,
          duration: 0.85,
          times: [0, 0.294118, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("headline"),
        { y: [48, 48, 0] },
        {
          at: 0,
          duration: 1.05,
          times: [0, 0.238095, 1],
          ease: ["linear", [0.16, 1, 0.3, 1]],
        },
      ],
      [
        el("cta"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 1.1,
          times: [0, 0.545455, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("cta"),
        { backgroundColor: ["#16130f", "#16130f", "#ff6a3d"] },
        {
          at: 0,
          duration: 1.6,
          times: [0, 0.6875, 1],
          ease: ["linear", [0.42, 0, 0.58, 1]],
          mixer: mixSrgb,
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
      data-ms-stage="hero-entrance"
      aria-label="Hero entrance"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#f4f1ea]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[1010px] top-[200px] w-[330px] h-[330px] box-border bg-[#ff6a3d] rounded-[50%] opacity-0 [transform:scale(0.6)]"
        data-ms-id="orb"
        aria-hidden="true"
      />
      <p
        className="absolute left-[120px] top-[250px] w-[520px] h-[32px] box-border m-0 max-w-none text-[#5b5348] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0"
        data-ms-id="eyebrow"
      >
        New · Spring collection
      </p>
      <p
        className="absolute left-[120px] top-[296px] w-[860px] h-[120px] box-border m-0 max-w-none text-[#16130f] [font-family:ui-sans-serif,system-ui,sans-serif] text-[96px] font-extrabold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual [filter:blur(calc(var(--ms-blur,0)_*_1px))] opacity-0 [--ms-blur:12] [transform:translate(0,48px)]"
        data-ms-id="headline"
      >
        Explore the world
      </p>
      <div
        className="absolute left-[120px] top-[468px] w-[220px] h-[64px] box-border bg-[#16130f] rounded-[32px] opacity-0"
        data-ms-id="cta"
        aria-hidden="true"
      />
    </section>
  );
}
