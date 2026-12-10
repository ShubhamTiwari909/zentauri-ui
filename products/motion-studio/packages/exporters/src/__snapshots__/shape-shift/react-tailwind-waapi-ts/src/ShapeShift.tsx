import { useEffect, useRef } from "react";

// The browser's own animation engine, the Web Animations API: there is nothing to install.

// Springs, as linear() curves sampled from the same spring the editor previews.
const ease = {
  spring1:
    "linear(0, 0.00493, 0.01897, 0.04102, 0.07001, 0.10493, 0.14482, 0.18875, 0.23589, 0.28542, 0.33663, 0.38883, 0.44141, 0.49383, 0.54559, 0.59627, 0.64549, 0.69292, 0.7383, 0.7814, 0.82206, 0.86012, 0.89551, 0.92816, 0.95805, 0.98517, 1.00957, 1.03128, 1.0504, 1.067, 1.08119, 1.09309, 1.10284, 1.11055, 1.11638, 1.12046, 1.12294, 1.12397, 1.12369, 1.12225, 1.11977, 1.1164, 1.11226, 1.10747, 1.10214, 1.0964, 1.09033, 1.08402, 1.07758, 1.07106, 1.06455, 1.0581, 1.05177, 1.04561, 1.03967, 1.03397, 1.02854, 1.02342, 1.01861, 1.01412, 1.00998, 1.00618, 1.00272, 0.99961, 0.99682, 0.99437, 0.99222, 0.99038, 0.98883, 0.98755, 0.98653, 0.98574, 0.98518, 0.98482, 0.98464, 0.98463, 0.98478, 0.98505, 0.98544, 0.98593, 0.9865, 0.98715, 0.98785, 0.98859, 0.98936, 0.99016, 0.99097, 0.99177, 0.99258, 0.99337, 0.99414, 0.99488, 0.9956, 0.99628, 0.99693, 0.99753, 0.9981, 0.99863, 0.99911, 0.99955, 0.99995, 1.0003, 1.00062, 1.0009, 1.00113, 1.00134, 1.0015, 1.00164, 1.00174, 1.00182, 1.00187, 1.0019, 1.00191, 1.00189, 1.00186, 1.00182, 1.00176, 1.00169, 1.00162, 1.00153, 1.00144, 1.00135, 1.00125, 1.00115, 1.00105, 1)",
};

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
  // A morphing path's outline is the d attribute of the <path> inside its layer.
  const shape = (id: string) => el(id).querySelector("path")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = group(1200, [
    animate(
      shape("blob"),
      [
        {
          offset: 0,
          d: 'path("M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z")',
        },
        {
          offset: 0.166667,
          d: 'path("M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z")',
          easing: ease.spring1,
        },
        {
          offset: 1,
          d: 'path("M 100 15 L 109.82 25.44 L 116.93 36.81 L 121.29 48.61 L 122.92 60.31 L 124.33 68.30 L 135.18 64.82 L 147.24 63.75 L 160.04 65.33 L 173.10 69.72 L 178.32 79.01 L 170.68 90.69 L 161.50 100 L 151.27 106.75 L 140.49 110.85 L 140.54 116.79 L 146.48 126.83 L 150.34 138.63 L 151.80 151.80 L 150.55 165.88 L 138.58 166.83 L 125.78 162.25 L 114.90 155.62 L 106.24 147.38 L 100 138 L 93.76 147.38 L 85.10 155.62 L 74.22 162.25 L 61.42 166.83 L 49.45 165.88 L 48.20 151.80 L 49.66 138.63 L 53.52 126.83 L 59.46 116.79 L 59.51 110.85 L 48.73 106.75 L 38.50 100 L 29.32 90.69 L 21.68 79.01 L 26.90 69.72 L 39.96 65.33 L 52.76 63.75 L 64.82 64.82 L 75.67 68.30 L 77.08 60.31 L 78.71 48.61 L 83.07 36.81 L 90.18 25.44 Z")',
        },
      ],
      1200,
    ),
    animate(
      el("caption-one"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      500,
    ),
  ]);

  // Pinned: the animation stays at the top of the window for 2 windows of scroll while this plays.
  const story = group(1000, [
    animate(
      el("blob"),
      [
        { offset: 0, rotate: "0deg", easing: "cubic-bezier(0.42, 0, 0.58, 1)" },
        { offset: 1, rotate: "45deg" },
      ],
      1000,
    ),
    animate(
      shape("wave"),
      [
        {
          offset: 0,
          d: 'path("M 0 50 C 25 0, 75 100, 100 50")',
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, d: 'path("M 0 50 C 25 100, 75 0, 100 50")' },
      ],
      1000,
    ),
    animate(
      el("caption-two"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.571429, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      700,
    ),
    animate(
      el("caption-one"),
      [
        { offset: 0, translate: "0px 0px" },
        {
          offset: 0.5,
          translate: "0px 0px",
          easing: "cubic-bezier(0.42, 0, 1, 1)",
        },
        { offset: 1, translate: "0px -40px" },
      ],
      600,
      0,
      "add",
    ),
    animate(
      el("progress"),
      [
        { offset: 0, translate: "-1440px 0px" },
        { offset: 1, translate: "0px 0px" },
      ],
      1000,
      0,
      "add",
    ),
  ]);

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.seek(timeline.duration);
  } else {
    timeline.play();
  }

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

  // Stop the animations and everything that plays them: the elements go back to their own styles.
  return () => {
    removeEventListener("scroll", follow);
    removeEventListener("resize", follow);
    timeline.cancel();
    story.cancel();
  };
}

export default function ShapeShift() {
  const scope = useRef<HTMLElement>(null);

  // Plays once the stage is on the page; the function play() returns stops it on unmount.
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
