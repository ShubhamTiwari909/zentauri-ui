// The browser's own animation engine, the Web Animations API: there is nothing to install.

// The CSS variables it animates, registered so they blend smoothly instead of jumping.
for (const [name, initialValue, inherits] of [
  ["--ms-grayscale", "0", false],
] as const) {
  try {
    CSS.registerProperty({ name, syntax: "<number>", initialValue, inherits });
  } catch {
    // Already registered.
  }
}

/** One layer's animation: it holds its first and last keyframes before and after it plays. */
const animate = (
  target: Element,
  keyframes: Keyframe[],
  length: number,
  delay = 0,
  composite: CompositeOperation = "replace",
) =>
  target.animate(keyframes, {
    duration: length,
    delay,
    fill: "both",
    composite,
  });

/**
 * A timeline: its layers' animations, paused, each padded to the timeline's length so they
 * play, reverse and seek as one.
 */
function group(duration: number, animations: Animation[]) {
  for (const animation of animations) {
    const { delay = 0, duration: length = 0 } = animation.effect!.getTiming();
    animation.effect!.updateTiming({
      endDelay: duration - Number(delay) - Number(length),
    });
    animation.pause();
  }
  return {
    duration,
    get time() {
      return Number(animations[0]?.currentTime ?? 0);
    },
    get rate() {
      return animations[0]?.playbackRate ?? 1;
    },
    seek(time: number) {
      for (const animation of animations) animation.currentTime = time;
    },
    play(rate = 1) {
      for (const animation of animations) {
        animation.playbackRate = rate;
        animation.play();
      }
    },
    pause() {
      for (const animation of animations) animation.pause();
    },
    cancel() {
      for (const animation of animations) animation.cancel();
    },
  };
}

type Timeline = ReturnType<typeof group>;

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
export function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = group(1100, [
    animate(
      el("card"),
      [
        {
          offset: 0,
          translate: "0px 80px",
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      700,
      0,
      "add",
    ),
    animate(
      el("card"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      400,
    ),
    animate(
      el("card"),
      [
        { offset: 0, rotate: "-4deg", easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, rotate: "0deg" },
      ],
      900,
    ),
    animate(
      el("photo"),
      [
        {
          offset: 0,
          translate: "0px 80px",
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      700,
      0,
      "add",
    ),
    animate(
      el("photo"),
      [
        { offset: 0, rotate: "-4deg", easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, rotate: "0deg" },
      ],
      900,
    ),
    animate(
      el("photo"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.285714, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      700,
    ),
    animate(
      el("photo"),
      [
        { offset: 0, "--ms-grayscale": 1 },
        {
          offset: 0.2,
          "--ms-grayscale": 1,
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, "--ms-grayscale": 0 },
      ],
      1000,
    ),
    animate(
      el("title"),
      [
        { offset: 0, translate: "-24px 0px" },
        {
          offset: 0.375,
          translate: "-24px 0px",
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      800,
      0,
      "add",
    ),
    animate(
      el("title"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.428571, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      700,
    ),
    animate(
      el("badge"),
      [
        { offset: 0, scale: 0 },
        { offset: 0.545455, scale: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        {
          offset: 0.818182,
          scale: 1.15,
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, scale: 1 },
      ],
      1100,
    ),
    animate(
      el("price"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.75, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      1000,
    ),
  ]);

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.seek(timeline.duration);
  } else {
    timeline.play();
  }

  // Stop the animation: the elements go back to their own styles.
  return () => {
    timeline.cancel();
  };
}
