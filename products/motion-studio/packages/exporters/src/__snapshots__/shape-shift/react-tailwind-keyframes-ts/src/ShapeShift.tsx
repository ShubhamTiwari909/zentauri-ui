import { useEffect, useRef } from "react";
import "./ShapeShift.animation.css";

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

export default function ShapeShift() {
  const scope = useRef<HTMLElement>(null);

  // The stylesheet plays the load animation; play() plays the triggered timelines.
  useEffect(() => play(scope.current!), []);

  return (
    <div className="h-[calc(100vh_*_3)]" data-ms-pin="shape-shift">
      <section
        ref={scope}
        className="sticky top-0 w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
        data-ms-stage="shape-shift"
        aria-label="Shape shift"
      >
        <div
          className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#16130f]"
          data-ms-id="backdrop"
          aria-hidden="true"
        />
        <div
          className="absolute left-[160px] top-[210px] w-[480px] h-[480px] box-border"
          data-ms-id="blob"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 200 200"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            overflow="visible"
          >
            <path
              d="M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z"
              fill="#ff9a5a33"
              stroke="#ff9a5a"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pathLength="1"
              strokeDasharray="1"
              style={{ strokeDashoffset: "calc(1 - var(--ms-draw, 1))" }}
            />
          </svg>
        </div>
        <div
          className="absolute left-[760px] top-[160px] w-[520px] h-[160px] box-border"
          data-ms-id="wave"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            overflow="visible"
          >
            <path
              d="M 0 50 C 25 0, 75 100, 100 50"
              fill="none"
              stroke="#7fd1b9"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pathLength="1"
              strokeDasharray="1"
              style={{ strokeDashoffset: "calc(1 - var(--ms-draw, 1))" }}
            />
          </svg>
        </div>
        <p
          className="absolute left-[760px] top-[400px] w-[560px] h-[200px] box-border m-0 max-w-none text-[#f6f2ea] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[64px] font-bold leading-[1.05] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="caption-one"
        >
          {"Every shape\nhas a next one."}
        </p>
        <p
          className="absolute left-[760px] top-[400px] w-[560px] h-[200px] box-border m-0 max-w-none text-[#ff9a5a] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[64px] font-bold leading-[1.05] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="caption-two"
        >
          {"Scroll, and it\nbecomes it."}
        </p>
        <div
          className="absolute left-0 top-[880px] w-[1440px] h-[20px] box-border bg-[#7fd1b9]"
          data-ms-id="progress"
          aria-hidden="true"
        />
      </section>
    </div>
  );
}
