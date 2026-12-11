import { useEffect, useRef } from "react";
import styles from "./PricingCard.module.css";
import "./PricingCard.animation.css";

// The stylesheet plays the load animation by itself. This script plays the rest: each
// triggered timeline's CSS animations wait paused, and it plays them as one.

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
  /** A timeline's CSS animations, found by the name their @keyframes share. */
  const animationsOf = (prefix: string) =>
    stage
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName.startsWith(prefix),
      );

  // Hover on "Plan card": plays on enter, reverses on leave.
  const lift = group(600, animationsOf("ms-pricing-card-lift-"));

  // Click on "Choose plan": each click plays it forward, then back.
  const choose = group(700, animationsOf("ms-pricing-card-choose-"));

  // Interactions. Under reduced motion they jump to their end or start instead of animating.
  const forward = (timeline: Timeline) => {
    if (reduced) timeline.seek(timeline.duration);
    else if (timeline.time < timeline.duration || timeline.rate < 0)
      timeline.play(1);
  };
  const back = (timeline: Timeline) => {
    if (reduced) timeline.seek(0);
    else if (timeline.time > 0) timeline.play(-1);
  };
  const toggle = (timeline: Timeline) =>
    timeline.rate > 0 && timeline.time > 0 ? back(timeline) : forward(timeline);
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

  // Stop playing the triggered timelines: remove what plays them. The stylesheet keeps the rest.
  return () => {
    listeners.abort();
  };
}

export default function PricingCard() {
  const scope = useRef<HTMLElement>(null);

  // The stylesheet plays the load animation; play() plays the triggered timelines.
  useEffect(() => play(scope.current!), []);

  return (
    <section
      ref={scope}
      className={styles["ms-pricing-card"]}
      data-ms-stage="pricing-card"
      aria-label="Pricing card"
    >
      <div
        className={styles["ms-pricing-card__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-pricing-card__glow"]}
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div className={styles["ms-pricing-card__plan"]} data-ms-id="plan">
        <div
          className={styles["ms-pricing-card__surface"]}
          data-ms-id="surface"
          aria-hidden="true"
        />
        <p className={styles["ms-pricing-card__eyebrow"]} data-ms-id="eyebrow">
          STUDIO
        </p>
        <p className={styles["ms-pricing-card__title"]} data-ms-id="title">
          Studio plan
        </p>
        <p className={styles["ms-pricing-card__price"]} data-ms-id="price">
          $24 / month
        </p>
        <div
          className={styles["ms-pricing-card__features"]}
          data-ms-id="features"
        >
          <p
            className={styles["ms-pricing-card__feature-projects"]}
            data-ms-id="feature-projects"
          >
            {"✓  Unlimited projects"}
          </p>
          <p
            className={styles["ms-pricing-card__feature-exports"]}
            data-ms-id="feature-exports"
          >
            {"✓  Every export target"}
          </p>
          <p
            className={styles["ms-pricing-card__feature-motion"]}
            data-ms-id="feature-motion"
          >
            {"✓  Springs, stagger and triggers"}
          </p>
        </div>
        <div
          className={styles["ms-pricing-card__button"]}
          data-ms-id="button"
          role="button"
          tabIndex={0}
          aria-label="Choose plan"
        >
          <div
            className={styles["ms-pricing-card__button-surface"]}
            data-ms-id="button-surface"
            aria-hidden="true"
          />
          <p
            className={styles["ms-pricing-card__button-label"]}
            data-ms-id="button-label"
          >
            Choose plan
          </p>
          <div
            className={styles["ms-pricing-card__check"]}
            data-ms-id="check"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
