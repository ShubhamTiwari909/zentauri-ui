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

  // Pinned: the animation stays at the top of the window for 2 windows of scroll while this plays.
  const story = group(1000, animationsOf("ms-shape-shift-story-"));

  // Interactions. Under reduced motion they jump to their end or start instead of animating.
  // Scroll: a timeline's time follows the page's scroll between its start and end lines, where
  // a point on its layer ([0–1 down the layer, 0–1 down the window]) crosses a line in the window.
  const scrolled: [
    Element,
    readonly [number, number],
    readonly [number, number],
    Timeline,
  ][] = [[stage.parentElement!, [0, 0], [1, 1], story]];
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

  // Stop playing the triggered timelines: remove what plays them. The stylesheet keeps the rest.
  return () => {
    removeEventListener("scroll", follow);
    removeEventListener("resize", follow);
  };
}
