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
export function play(stage: HTMLElement): () => void {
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

  // Scroll past "Chart line": its progress follows the page's scroll.
  const chart = group(1000, animationsOf("ms-scroll-story-chart-"));

  // "Badge label" in view: plays while it's in view, back when it leaves.
  const badge = group(700, animationsOf("ms-scroll-story-badge-"));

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
  // Scroll: a timeline's time follows the page's scroll between its start and end lines, where
  // a point on its layer ([0–1 down the layer, 0–1 down the window]) crosses a line in the window.
  const scrolled: [
    Element,
    readonly [number, number],
    readonly [number, number],
    Timeline,
  ][] = [[el("chart"), [0, 1], [0.5, 0.5], chart]];
  const follow = () => {
    for (const [target, start, end, timeline] of scrolled) {
      const { top, height } = target.getBoundingClientRect();
      const line = ([at, view]: readonly [number, number]) =>
        top + height * at - innerHeight * view;
      const progress = line(start) / (line(start) - line(end));
      timeline.seek(
        reduced
          ? timeline.duration
          : Math.min(1, Math.max(0, progress)) * timeline.duration,
      );
    }
  };
  follow();
  addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", follow);

  // In view: plays while any part of the layer is in the window, less its inset.
  const seen1 = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return back(badge);
      forward(badge);
    },
    { rootMargin: "-15% 0px -15% 0px" },
  );
  seen1.observe(el("badge-label"));

  // Stop playing the triggered timelines: remove what plays them. The stylesheet keeps the rest.
  return () => {
    removeEventListener("scroll", follow);
    removeEventListener("resize", follow);
    seen1.disconnect();
  };
}
