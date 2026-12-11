import { useEffect, useRef } from "react";

// The browser's own animation engine, the Web Animations API: there is nothing to install.

// The CSS variables it animates, registered so they blend smoothly instead of jumping.
for (const [name, initialValue, inherits] of [
  ["--ms-draw", "1", true],
] as const) {
  try {
    CSS.registerProperty({ name, syntax: "<number>", initialValue, inherits });
  } catch {
    // Already registered.
  }
}

// Springs, as linear() curves sampled from the same spring the editor previews.
const ease = {
  spring1:
    "linear(0, 0.00368, 0.01409, 0.03036, 0.05166, 0.07723, 0.10637, 0.13846, 0.17289, 0.20915, 0.24674, 0.28525, 0.32428, 0.36349, 0.40257, 0.44126, 0.47933, 0.51657, 0.55283, 0.58795, 0.62181, 0.65434, 0.68544, 0.71508, 0.74321, 0.7698, 0.79486, 0.81839, 0.8404, 0.86091, 0.87997, 0.89759, 0.91384, 0.92876, 0.94239, 0.95481, 0.96605, 0.9762, 0.98529, 0.9934, 1.00058, 1.00689, 1.0124, 1.01715, 1.02121, 1.02463, 1.02746, 1.02976, 1.03156, 1.03292, 1.03388, 1.03448, 1.03476, 1.03475, 1.0345, 1.03402, 1.03336, 1.03254, 1.03158, 1.03051, 1.02935, 1.02812, 1.02683, 1.02551, 1.02416, 1.02279, 1.02143, 1.02008, 1.01874, 1.01743, 1.01615, 1.01491, 1.01371, 1.01256, 1.01145, 1.0104, 1.00939, 1.00844, 1.00754, 1.0067, 1.00591, 1.00517, 1.00449, 1.00385, 1.00326, 1.00272, 1.00222, 1.00177, 1.00136, 1.00099, 1.00066, 1.00036, 1.0001, 0.99986, 0.99966, 0.99948, 0.99933, 0.9992, 0.99909, 0.999, 1)",
  spring2:
    "linear(0, 0.00911, 0.0349, 0.07503, 0.12717, 0.18904, 0.25844, 0.33328, 0.41162, 0.49165, 0.57177, 0.65052, 0.72667, 0.79913, 0.86703, 0.92966, 0.98651, 1.03721, 1.08154, 1.11942, 1.15092, 1.17617, 1.19544, 1.20904, 1.21739, 1.22091, 1.22008, 1.21542, 1.20744, 1.19664, 1.18355, 1.16865, 1.15241, 1.13528, 1.11766, 1.09991, 1.08238, 1.06535, 1.04907, 1.03374, 1.01953, 1.00657, 0.99495, 0.98473, 0.97593, 0.96855, 0.96257, 0.95792, 0.95455, 0.95237, 0.95129, 0.95119, 0.95198, 0.95354, 0.95576, 0.95851, 0.9617, 0.96521, 0.96895, 0.97282, 0.97675, 0.98064, 0.98445, 0.9881, 0.99156, 0.99478, 0.99773, 1.00039, 1.00274, 1.00478, 1.0065, 1.00792, 1.00903, 1.00986, 1.01041, 1.01072, 1.01081, 1.01069, 1.01039, 1.00994, 1.00936, 1.00869, 1.00793, 1.00711, 1.00626, 1.0054, 1.00453, 1.00368, 1)",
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
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = group(1600, [
    animate(
      el("underline"),
      [
        { offset: 0, "--ms-draw": 0 },
        {
          offset: 0.181818,
          "--ms-draw": 0,
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, "--ms-draw": 1 },
      ],
      1100,
    ),
    ...["icon-ring", "icon-check", "icon-star"].map((id, i) =>
      animate(
        el(id),
        [
          { offset: 0, "--ms-draw": 0 },
          { offset: 0.384615, "--ms-draw": 0, easing: ease.spring1 },
          { offset: 1, "--ms-draw": 1 },
        ],
        1300,
        [0, 150, 300][i],
      ),
    ),
  ]);

  // Scroll past "Chart line": its progress follows the page's scroll.
  const chart = group(1000, [
    animate(
      el("panel"),
      [
        {
          offset: 0,
          translate: "0px 60px",
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      600,
      0,
      "add",
    ),
    animate(
      el("chart"),
      [
        { offset: 0, "--ms-draw": 0 },
        { offset: 0.2, "--ms-draw": 0 },
        { offset: 1, "--ms-draw": 1 },
      ],
      1000,
    ),
    animate(
      el("chart-dot"),
      [
        { offset: 0, translate: "0px 0px" },
        { offset: 0.2, translate: "0px 0px" },
        { offset: 0.225, translate: "16.77px 0px" },
        { offset: 0.25, translate: "33.54px 0px" },
        { offset: 0.275, translate: "50.32px 0px" },
        { offset: 0.3, translate: "67.09px 0px" },
        { offset: 0.325, translate: "83.86px 0px" },
        { offset: 0.35, translate: "101.87px 0px" },
        { offset: 0.375, translate: "120.6px 0px" },
        { offset: 0.4, translate: "139.33px 0px" },
        { offset: 0.425, translate: "158.06px 0px" },
        { offset: 0.45, translate: "176.79px 0px" },
        { offset: 0.475, translate: "191.89px 0px" },
        { offset: 0.5, translate: "206.23px 0px" },
        { offset: 0.525, translate: "220.57px 0px" },
        { offset: 0.55, translate: "234.91px 0px" },
        { offset: 0.575, translate: "249.25px 0px" },
        { offset: 0.6, translate: "263.59px 0px" },
        { offset: 0.625, translate: "280.35px 0px" },
        { offset: 0.65, translate: "299.08px 0px" },
        { offset: 0.675, translate: "317.81px 0px" },
        { offset: 0.7, translate: "336.54px 0px" },
        { offset: 0.725, translate: "355.27px 0px" },
        { offset: 0.75, translate: "371.32px 0px" },
        { offset: 0.775, translate: "386.47px 0px" },
        { offset: 0.8, translate: "401.61px 0px" },
        { offset: 0.825, translate: "416.76px 0px" },
        { offset: 0.85, translate: "431.9px 0px" },
        { offset: 0.875, translate: "447.05px 0px" },
        { offset: 0.9, translate: "465.08px 0px" },
        { offset: 0.925, translate: "483.81px 0px" },
        { offset: 0.95, translate: "502.54px 0px" },
        { offset: 0.975, translate: "521.27px 0px" },
        { offset: 1, translate: "540px 0px" },
      ],
      1000,
      0,
      "add",
    ),
    animate(
      el("chart-dot"),
      [
        { offset: 0, translate: "0px 0px" },
        { offset: 0.2, translate: "0px 0px" },
        { offset: 0.225, translate: "0px -9.32px" },
        { offset: 0.25, translate: "0px -18.64px" },
        { offset: 0.275, translate: "0px -27.95px" },
        { offset: 0.3, translate: "0px -37.27px" },
        { offset: 0.325, translate: "0px -46.59px" },
        { offset: 0.35, translate: "0px -47.36px" },
        { offset: 0.375, translate: "0px -43.2px" },
        { offset: 0.4, translate: "0px -39.04px" },
        { offset: 0.425, translate: "0px -34.87px" },
        { offset: 0.45, translate: "0px -30.71px" },
        { offset: 0.475, translate: "0px -40.57px" },
        { offset: 0.5, translate: "0px -53.31px" },
        { offset: 0.525, translate: "0px -66.06px" },
        { offset: 0.55, translate: "0px -78.81px" },
        { offset: 0.575, translate: "0px -91.55px" },
        { offset: 0.6, translate: "0px -104.3px" },
        { offset: 0.625, translate: "0px -107.7px" },
        { offset: 0.65, translate: "0px -103.54px" },
        { offset: 0.675, translate: "0px -99.37px" },
        { offset: 0.7, translate: "0px -95.21px" },
        { offset: 0.725, translate: "0px -91.05px" },
        { offset: 0.75, translate: "0px -98.81px" },
        { offset: 0.775, translate: "0px -110.59px" },
        { offset: 0.8, translate: "0px -122.37px" },
        { offset: 0.825, translate: "0px -134.15px" },
        { offset: 0.85, translate: "0px -145.93px" },
        { offset: 0.875, translate: "0px -157.7px" },
        { offset: 0.9, translate: "0px -156.65px" },
        { offset: 0.925, translate: "0px -152.49px" },
        { offset: 0.95, translate: "0px -148.32px" },
        { offset: 0.975, translate: "0px -144.16px" },
        { offset: 1, translate: "0px -140px" },
      ],
      1000,
      0,
      "add",
    ),
  ]);

  // "Badge label" in view: plays while it's in view, back when it leaves.
  const badge = group(700, [
    animate(
      el("badge"),
      [
        { offset: 0, scale: 0.6, easing: ease.spring2 },
        { offset: 1, scale: 1 },
      ],
      700,
    ),
    animate(
      el("badge"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      300,
    ),
    animate(
      el("badge-label"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.333333, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      450,
    ),
  ]);

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.seek(timeline.duration);
  } else {
    timeline.play();
  }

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

  // Stop the animations and everything that plays them: the elements go back to their own styles.
  return () => {
    removeEventListener("scroll", follow);
    removeEventListener("resize", follow);
    seen1.disconnect();
    timeline.cancel();
    chart.cancel();
    badge.cancel();
  };
}

export default function ScrollStory() {
  const scope = useRef<HTMLElement>(null);

  // Plays once the stage is on the page; the function play() returns stops it on unmount.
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
