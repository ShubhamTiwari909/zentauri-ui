import { animate, stagger, type AnimationPlaybackControls } from "motion";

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
  // A staggered group animates its layers, in stacking order.
  const kids = (id: string) => [...el(id).children];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = animate(
    [
      [
        el("plan"),
        { y: [60, 0] },
        { at: 0, duration: 0.9, ease: spring(170, 18, 1, 0.9) },
      ],
      [
        el("plan"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.4, ease: [0, 0, 0.58, 1] },
      ],
      [
        kids("features"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.65,
          times: [0, 0.538462, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
          delay: stagger(0.09),
        },
      ],
      [
        kids("features"),
        { x: [-16, -16, 0] },
        {
          at: 0,
          duration: 0.95,
          times: [0, 0.368421, 1],
          ease: ["linear", spring(300, 22, 1, 0.6)],
          delay: stagger(0.09),
        },
      ],
      { name: "Settled", at: 0.9 }, // Marker
    ],
    { autoplay: false },
  );

  // Hover on "Plan card": plays on enter, reverses on leave.
  const lift = animate(
    [
      [
        el("plan"),
        { scale: [1, 1.03] },
        { at: 0, duration: 0.6, ease: spring(260, 20, 1, 0.6) },
      ],
      [
        el("glow"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.3, ease: [0, 0, 0.58, 1] },
      ],
    ],
    { autoplay: false },
  );

  // Click on "Choose plan": each click plays it forward, then back.
  const choose = animate(
    [
      [
        el("button-surface"),
        { backgroundColor: ["#1f1a14", "#2f9e6b"] },
        { at: 0, duration: 0.3, ease: [0.42, 0, 0.58, 1], mixer: mixSrgb },
      ],
      [
        el("check"),
        { scale: [0, 0, 1] },
        {
          at: 0,
          duration: 0.7,
          times: [0, 0.142857, 1],
          ease: ["linear", spring(500, 14, 1, 0.6)],
        },
      ],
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
  const forward = (animation: AnimationPlaybackControls) => {
    if (reduced) return animation.complete();
    animation.speed = 1;
    animation.play();
  };
  const back = (animation: AnimationPlaybackControls) => {
    if (reduced) {
      animation.time = 0;
      return animation.pause();
    }
    animation.speed = -1;
    animation.play();
  };
  const toggle = (animation: AnimationPlaybackControls) =>
    animation.speed > 0 && animation.time > 0
      ? back(animation)
      : forward(animation);
  const listeners = new AbortController();
  const on = (id: string, type: string, handler: (event: Event) => void) =>
    el(id).addEventListener(type, handler, { signal: listeners.signal });
  // A clickable layer is a button: Enter and Space press it too.
  const onPress = (id: string, handler: () => void) => {
    on(id, "click", handler);
    on(id, "keydown", (event) => {
      const { key } = event as KeyboardEvent;
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        handler();
      }
    });
  };

  on("plan", "pointerenter", () => forward(lift));
  on("plan", "pointerleave", () => back(lift));
  onPress("button", () => toggle(choose));

  // Stop the animations, return every element to its starting state and remove what plays them.
  return () => {
    listeners.abort();
    timeline.cancel();
    lift.cancel();
    choose.cancel();
  };
}
