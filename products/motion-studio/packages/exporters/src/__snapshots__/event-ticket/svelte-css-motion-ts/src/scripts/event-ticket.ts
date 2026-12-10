import { animate, stagger } from "motion";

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

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
export function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  // A split text animates its letters or words, in reading order.
  const pieces = (id: string) => [
    ...el(id).querySelectorAll<HTMLElement>("[data-ms-piece]"),
  ];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = animate(
    [
      [
        el("glow"),
        { scale: [0.6, 1] },
        { at: 0, duration: 1.2, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("glow"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.8, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("ticket"),
        { y: [120, 0] },
        { at: 0, duration: 0.8, ease: [0.16, 1, 0.3, 1] },
      ],
      [
        el("ticket"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.4, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("ticket"),
        { rotate: [4, -4] },
        { at: 0, duration: 0.9, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("title"),
        { y: [16, 16, 0] },
        {
          at: 0,
          duration: 0.8,
          times: [0, 0.375, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        pieces("title"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.6,
          times: [0, 0.5, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
          delay: stagger(0.04),
        },
      ],
      [
        el("eyebrow"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.7,
          times: [0, 0.571429, 1],
          ease: ["linear", "linear"],
        },
      ],
      [
        el("seat"),
        { scale: [0, 0, 1] },
        {
          at: 0,
          duration: 1,
          times: [0, 0.7, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("seat"),
        { backgroundColor: ["#241b3d", "#241b3d", "#ff6a3d"] },
        {
          at: 0,
          duration: 1.4,
          times: [0, 0.714286, 1],
          ease: ["linear", [0.42, 0, 0.58, 1]],
          mixer: mixSrgb,
        },
      ],
      [
        el("seat-label"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 1.05,
          times: [0, 0.809524, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      { name: "Landed", at: 0.9 }, // Marker
    ],
    { autoplay: false },
  );

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.complete();
  } else {
    timeline.play();
  }

  // Stop the animation and return every element to its starting state.
  return () => {
    timeline.cancel();
  };
}
