import { useEffect, useRef } from "react";
import styles from "./HeroEntrance.module.css";

// The browser's own animation engine, the Web Animations API: there is nothing to install.

// The CSS variables it animates, registered so they blend smoothly instead of jumping.
for (const [name, initialValue, inherits] of [
  ["--ms-blur", "0", false],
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
function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = group(1600, [
    animate(
      el("orb"),
      [
        { offset: 0, scale: 0.6, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
        { offset: 1, scale: 1 },
      ],
      1200,
    ),
    animate(
      el("orb"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      600,
    ),
    animate(
      el("eyebrow"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.230769, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      650,
    ),
    animate(
      el("headline"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.263158, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      950,
    ),
    animate(
      el("headline"),
      [
        { offset: 0, "--ms-blur": 12 },
        {
          offset: 0.294118,
          "--ms-blur": 12,
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        { offset: 1, "--ms-blur": 0 },
      ],
      850,
    ),
    animate(
      el("headline"),
      [
        { offset: 0, translate: "0px 48px" },
        {
          offset: 0.238095,
          translate: "0px 48px",
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      1050,
      0,
      "add",
    ),
    animate(
      el("cta"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.545455, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      1100,
    ),
    animate(
      el("cta"),
      [
        { offset: 0, backgroundColor: "#16130f" },
        {
          offset: 0.6875,
          backgroundColor: "#16130f",
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, backgroundColor: "#ff6a3d" },
      ],
      1600,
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

export default function HeroEntrance() {
  const scope = useRef<HTMLElement>(null);

  // Plays once the stage is on the page; the function play() returns stops it on unmount.
  useEffect(() => play(scope.current!), []);

  return (
    <section
      ref={scope}
      className={styles["ms-hero-entrance"]}
      data-ms-stage="hero-entrance"
      aria-label="Hero entrance"
    >
      <div
        className={styles["ms-hero-entrance__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-hero-entrance__orb"]}
        data-ms-id="orb"
        aria-hidden="true"
      />
      <p className={styles["ms-hero-entrance__eyebrow"]} data-ms-id="eyebrow">
        New · Spring collection
      </p>
      <p className={styles["ms-hero-entrance__headline"]} data-ms-id="headline">
        Explore the world
      </p>
      <div
        className={styles["ms-hero-entrance__cta"]}
        data-ms-id="cta"
        aria-hidden="true"
      />
    </section>
  );
}
