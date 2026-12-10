import { useEffect, useRef } from "react";
import styles from "./LoadingDots.module.css";

// The browser's own animation engine, the Web Animations API: there is nothing to install.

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

  const timeline = group(1200, [
    animate(
      el("dot-1"),
      [
        {
          offset: 0,
          translate: "0px 0px",
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        {
          offset: 0.5,
          translate: "0px -40px",
          easing: "cubic-bezier(0.42, 0, 1, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      600,
      0,
      "add",
    ),
    animate(
      el("dot-2"),
      [
        { offset: 0, translate: "0px 0px" },
        {
          offset: 0.2,
          translate: "0px 0px",
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        {
          offset: 0.6,
          translate: "0px -40px",
          easing: "cubic-bezier(0.42, 0, 1, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      750,
      0,
      "add",
    ),
    animate(
      el("dot-3"),
      [
        { offset: 0, translate: "0px 0px" },
        {
          offset: 0.333333,
          translate: "0px 0px",
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        {
          offset: 0.666667,
          translate: "0px -40px",
          easing: "cubic-bezier(0.42, 0, 1, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      900,
      0,
      "add",
    ),
    animate(
      el("dot-2"),
      [
        { offset: 0, backgroundColor: "#7c8cff" },
        {
          offset: 0.2,
          backgroundColor: "#7c8cff",
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        {
          offset: 0.6,
          backgroundColor: "#ff7ab6",
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, backgroundColor: "#7c8cff" },
      ],
      750,
    ),
    animate(
      el("dot-3"),
      [
        { offset: 0, scale: 1 },
        { offset: 0.333333, scale: 1, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        {
          offset: 0.666667,
          scale: 1.25,
          easing: "cubic-bezier(0.42, 0, 1, 1)",
        },
        { offset: 1, scale: 1 },
      ],
      900,
    ),
    animate(
      el("label"),
      [
        { offset: 0, opacity: 0.4, easing: "cubic-bezier(0.42, 0, 0.58, 1)" },
        { offset: 0.5, opacity: 1, easing: "cubic-bezier(0.42, 0, 0.58, 1)" },
        { offset: 1, opacity: 0.4 },
      ],
      1200,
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

export default function LoadingDots() {
  const scope = useRef<HTMLElement>(null);

  // Plays once the stage is on the page; the function play() returns stops it on unmount.
  useEffect(() => play(scope.current!), []);

  return (
    <section
      ref={scope}
      className={styles["ms-loading-dots"]}
      data-ms-stage="loading-dots"
      aria-label="Loading dots"
    >
      <div
        className={styles["ms-loading-dots__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-loading-dots__dot-1"]}
        data-ms-id="dot-1"
        aria-hidden="true"
      />
      <div
        className={styles["ms-loading-dots__dot-2"]}
        data-ms-id="dot-2"
        aria-hidden="true"
      />
      <div
        className={styles["ms-loading-dots__dot-3"]}
        data-ms-id="dot-3"
        aria-hidden="true"
      />
      <p className={styles["ms-loading-dots__label"]} data-ms-id="label">
        Loading
      </p>
    </section>
  );
}
