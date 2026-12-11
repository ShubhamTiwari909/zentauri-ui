import { animate, scroll, type AnimationPlaybackControls } from "motion";

// A damped spring from 0 to 1, starting at rest, as the editor previews it: Motion's
// stiffness, damping and mass, running in real time over a segment `duration` seconds long.
function spring(
  stiffness: number,
  damping: number,
  mass: number,
  duration: number,
) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const position = (t: number) => {
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      return (
        1 -
        Math.exp(-zeta * w0 * t) *
          (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t))
      );
    }
    if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    const root = w0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * w0 + root;
    const r2 = -zeta * w0 - root;
    return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
  };
  return (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : position(p * duration));
}

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
export function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  // A morphing path's outline is the d attribute of the <path> inside its layer.
  const shape = (id: string) => el(id).querySelector("path")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = animate(
    [
      [
        shape("blob"),
        {
          d: [
            "M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z",
            "M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z",
            "M 100 15 L 109.82 25.44 L 116.93 36.81 L 121.29 48.61 L 122.92 60.31 L 124.33 68.30 L 135.18 64.82 L 147.24 63.75 L 160.04 65.33 L 173.10 69.72 L 178.32 79.01 L 170.68 90.69 L 161.50 100 L 151.27 106.75 L 140.49 110.85 L 140.54 116.79 L 146.48 126.83 L 150.34 138.63 L 151.80 151.80 L 150.55 165.88 L 138.58 166.83 L 125.78 162.25 L 114.90 155.62 L 106.24 147.38 L 100 138 L 93.76 147.38 L 85.10 155.62 L 74.22 162.25 L 61.42 166.83 L 49.45 165.88 L 48.20 151.80 L 49.66 138.63 L 53.52 126.83 L 59.46 116.79 L 59.51 110.85 L 48.73 106.75 L 38.50 100 L 29.32 90.69 L 21.68 79.01 L 26.90 69.72 L 39.96 65.33 L 52.76 63.75 L 64.82 64.82 L 75.67 68.30 L 77.08 60.31 L 78.71 48.61 L 83.07 36.81 L 90.18 25.44 Z",
          ],
        },
        {
          at: 0,
          duration: 1.2,
          times: [0, 0.166667, 1],
          ease: ["linear", spring(160, 14, 1, 1)],
        },
      ],
      [
        el("caption-one"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.5, ease: [0, 0, 0.58, 1] },
      ],
    ],
    { autoplay: false },
  );

  // Pinned: the animation stays at the top of the window for 2 windows of scroll while this plays.
  const story = animate(
    [
      [
        el("blob"),
        { rotate: [0, 45] },
        { at: 0, duration: 1, ease: [0.42, 0, 0.58, 1] },
      ],
      [
        shape("wave"),
        {
          d: ["M 0 50 C 25 0, 75 100, 100 50", "M 0 50 C 25 100, 75 0, 100 50"],
        },
        { at: 0, duration: 1, ease: [0.42, 0, 0.58, 1] },
      ],
      [
        el("caption-two"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.7,
          times: [0, 0.571429, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("caption-one"),
        { y: [0, 0, -40] },
        {
          at: 0,
          duration: 0.6,
          times: [0, 0.5, 1],
          ease: ["linear", [0.42, 0, 1, 1]],
        },
      ],
      [
        el("progress"),
        { x: [-1440, 0] },
        { at: 0, duration: 1, ease: "linear" },
      ],
      { name: "Halfway", at: 0.5 }, // Marker
    ],
    { autoplay: false },
  );

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.complete();
  } else {
    timeline.play();
  }

  // Interactions. Under reduced motion they jump to their end or start instead of animating.
  // Motion's scroll() and inView() play these as the page scrolls; each returns a stop.
  const stops: (() => void)[] = [];
  if (reduced) story.complete();
  else
    stops.push(
      scroll(story, {
        target: stage.parentElement!,
        offset: ["start start", "end end"],
      }),
    );

  // Stop the animations, return every element to its starting state and remove what plays them.
  return () => {
    stops.forEach((stop) => stop());
    timeline.cancel();
    story.cancel();
  };
}
