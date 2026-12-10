import { useEffect, useRef } from "react";
import "./ScrollStory.animation.css";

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

export default function ScrollStory() {
  const scope = useRef<HTMLElement>(null);

  // The stylesheet plays the load animation; play() plays the triggered timelines.
  useEffect(() => play(scope.current!), []);

  return (
    <section
      ref={scope}
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="scroll-story"
      aria-label="Scroll story"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#f6f2ea]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <p
        className="absolute left-[120px] top-[90px] w-[900px] h-[96px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[80px] font-bold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="heading"
      >
        Draw, scroll, reveal
      </p>
      <div
        className="absolute left-[120px] top-[196px] w-[720px] h-[40px] box-border"
        data-ms-id="underline"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 720 40"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          overflow="visible"
        >
          <path
            d="M0 20 C 120 0, 240 40, 360 18 S 600 8, 720 24"
            fill="none"
            stroke="#ff6a3d"
            strokeWidth="6"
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
        className="absolute left-[120px] top-[300px] w-[360px] h-[96px] box-border"
        data-ms-id="icons"
      >
        <div
          className="absolute left-0 top-0 w-[96px] h-[96px] box-border"
          data-ms-id="icon-ring"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 96 96"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            overflow="visible"
          >
            <path
              d="M48 8 A 40 40 0 1 1 47.9 8"
              fill="none"
              stroke="#2a52be"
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
        <div
          className="absolute left-[132px] top-0 w-[96px] h-[96px] box-border"
          data-ms-id="icon-check"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 96 96"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            overflow="visible"
          >
            <path
              d="M20 50 L 40 70 L 78 28"
              fill="none"
              stroke="#2a52be"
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
        <div
          className="absolute left-[264px] top-0 w-[96px] h-[96px] box-border"
          data-ms-id="icon-star"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 96 96"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            overflow="visible"
          >
            <path
              d="M48 10 L 58 38 L 88 38 L 64 56 L 72 86 L 48 68 L 24 86 L 32 56 L 8 38 L 38 38 Z"
              fill="#2a52be22"
              stroke="#2a52be"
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
      </div>
      <div
        className="absolute left-[120px] top-[480px] w-[620px] h-[340px] box-border bg-[#ffffff] rounded-[20px] shadow-[0_16px_40px_-16px_#1f1a1433]"
        data-ms-id="panel"
        aria-hidden="true"
      />
      <div
        className="absolute left-[160px] top-[540px] w-[540px] h-[220px] box-border"
        data-ms-id="chart"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 540 220"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          overflow="visible"
        >
          <path
            d="M0 200 L 90 150 L 180 170 L 270 90 L 360 110 L 450 40 L 540 60"
            fill="none"
            stroke="#2f9e6b"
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
        className="absolute left-[152px] top-[732px] w-[16px] h-[16px] box-border bg-[#2c5cff] rounded-[50%] border-[3px] border-solid border-[#ffffff]"
        data-ms-id="chart-dot"
        aria-hidden="true"
      />
      <div
        className="absolute left-[960px] top-[540px] w-[240px] h-[240px] box-border bg-[#2a52be] rounded-[50%]"
        data-ms-id="badge"
        aria-hidden="true"
      />
      <p
        className="absolute left-[960px] top-[630px] w-[240px] h-[60px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[44px] font-extrabold leading-[1.1] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="badge-label"
      >
        New
      </p>
    </section>
  );
}
