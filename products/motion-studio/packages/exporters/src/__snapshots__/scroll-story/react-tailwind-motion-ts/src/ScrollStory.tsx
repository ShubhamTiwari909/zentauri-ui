import {
  inView,
  scroll,
  stagger,
  type AnimationPlaybackControls,
  useAnimate,
} from "motion/react";
import { useEffect } from "react";

// A damped spring from 0 to 1, starting at rest, as the editor previews it: Motion's
// stiffness, damping and mass, running in real time over a segment `duration` seconds long.
function spring(
  stiffness: number,
  damping: number,
  mass: number,
  duration: number,
) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const position = (t: number) => {
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      return (
        1 -
        Math.exp(-zeta * w0 * t) *
          (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t))
      );
    }
    if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    const root = w0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * w0 + root;
    const r2 = -zeta * w0 - root;
    return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
  };
  return (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : position(p * duration));
}

export default function ScrollStory() {
  const [scope, animate] = useAnimate();

  useEffect(() => {
    const el = (id: string) => `[data-ms-id="${id}"]`;
    // A staggered group animates its layers, in stacking order.
    const kids = (id: string) => `[data-ms-id="${id}"] > *`;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // useAnimate scopes selectors to this component.
    const timeline = animate([
      [
        el("underline"),
        { "--ms-draw": [0, 0, 1] },
        {
          at: 0,
          duration: 1.1,
          times: [0, 0.181818, 1],
          ease: ["linear", [0.42, 0, 0.58, 1]],
        },
      ],
      [
        kids("icons"),
        { "--ms-draw": [0, 0, 1] },
        {
          at: 0,
          duration: 1.3,
          times: [0, 0.384615, 1],
          ease: ["linear", spring(120, 16, 1, 0.8)],
          delay: stagger(0.15),
        },
      ],
    ]);

    // Scroll past "Chart line": its progress follows the page's scroll.
    const chart = animate(
      [
        [
          el("panel"),
          { y: [60, 0] },
          { at: 0, duration: 0.6, ease: [0, 0, 0.58, 1] },
        ],
        [
          el("chart"),
          { "--ms-draw": [0, 0, 1] },
          {
            at: 0,
            duration: 1,
            times: [0, 0.2, 1],
            ease: ["linear", "linear"],
          },
        ],
        [
          el("chart-dot"),
          {
            x: [
              0, 0, 16.77, 33.54, 50.32, 67.09, 83.86, 101.87, 120.6, 139.33,
              158.06, 176.79, 191.89, 206.23, 220.57, 234.91, 249.25, 263.59,
              280.35, 299.08, 317.81, 336.54, 355.27, 371.32, 386.47, 401.61,
              416.76, 431.9, 447.05, 465.08, 483.81, 502.54, 521.27, 540,
            ],
          },
          {
            at: 0,
            duration: 1,
            times: [
              0, 0.2, 0.225, 0.25, 0.275, 0.3, 0.325, 0.35, 0.375, 0.4, 0.425,
              0.45, 0.475, 0.5, 0.525, 0.55, 0.575, 0.6, 0.625, 0.65, 0.675,
              0.7, 0.725, 0.75, 0.775, 0.8, 0.825, 0.85, 0.875, 0.9, 0.925,
              0.95, 0.975, 1,
            ],
            ease: [
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
            ],
          },
        ],
        [
          el("chart-dot"),
          {
            y: [
              0, 0, -9.32, -18.64, -27.95, -37.27, -46.59, -47.36, -43.2,
              -39.04, -34.87, -30.71, -40.57, -53.31, -66.06, -78.81, -91.55,
              -104.3, -107.7, -103.54, -99.37, -95.21, -91.05, -98.81, -110.59,
              -122.37, -134.15, -145.93, -157.7, -156.65, -152.49, -148.32,
              -144.16, -140,
            ],
          },
          {
            at: 0,
            duration: 1,
            times: [
              0, 0.2, 0.225, 0.25, 0.275, 0.3, 0.325, 0.35, 0.375, 0.4, 0.425,
              0.45, 0.475, 0.5, 0.525, 0.55, 0.575, 0.6, 0.625, 0.65, 0.675,
              0.7, 0.725, 0.75, 0.775, 0.8, 0.825, 0.85, 0.875, 0.9, 0.925,
              0.95, 0.975, 1,
            ],
            ease: [
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
              "linear",
            ],
          },
        ],
      ],
      { autoplay: false },
    );

    // "Badge label" in view: plays while it's in view, back when it leaves.
    const badge = animate(
      [
        [
          el("badge"),
          { scale: [0.6, 1] },
          { at: 0, duration: 0.7, ease: spring(300, 15, 1, 0.7) },
        ],
        [
          el("badge"),
          { opacity: [0, 1] },
          { at: 0, duration: 0.3, ease: [0, 0, 0.58, 1] },
        ],
        [
          el("badge-label"),
          { opacity: [0, 0, 1] },
          {
            at: 0,
            duration: 0.45,
            times: [0, 0.333333, 1],
            ease: ["linear", [0, 0, 0.58, 1]],
          },
        ],
      ],
      { autoplay: false },
    );

    // Respect reduced motion: show the finished state without animating.
    if (reduced) timeline.complete();

    const node = (id: string) =>
      (scope.current as HTMLElement).querySelector<HTMLElement>(el(id))!;
    // Interactions. Under reduced motion they jump to their end or start instead of animating.
    const forward = (animation: AnimationPlaybackControls) => {
      if (reduced) return animation.complete();
      animation.speed = 1;
      animation.play();
    };
    const back = (animation: AnimationPlaybackControls) => {
      if (reduced) {
        animation.time = 0;
        return animation.pause();
      }
      animation.speed = -1;
      animation.play();
    };
    // Motion's scroll() and inView() play these as the page scrolls; each returns a stop.
    const stops: (() => void)[] = [];
    if (reduced) chart.complete();
    else
      stops.push(
        scroll(chart, { target: node("chart"), offset: ["0 1", "0.5 0.5"] }),
      );
    stops.push(
      inView(
        node("badge-label"),
        () => {
          forward(badge);
          return () => back(badge);
        },
        { margin: "-15% 0px -15% 0px" },
      ),
    );

    return () => {
      stops.forEach((stop) => stop());
      timeline.stop();
      chart.stop();
      badge.stop();
    };
  }, [animate]);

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
        className="absolute left-[120px] top-[196px] w-[720px] h-[40px] box-border [--ms-draw:0]"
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
          className="absolute left-0 top-0 w-[96px] h-[96px] box-border [--ms-draw:0]"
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
          className="absolute left-[132px] top-0 w-[96px] h-[96px] box-border [--ms-draw:0]"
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
          className="absolute left-[264px] top-0 w-[96px] h-[96px] box-border [--ms-draw:0]"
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
        className="absolute left-[120px] top-[480px] w-[620px] h-[340px] box-border bg-[#ffffff] rounded-[20px] shadow-[0_16px_40px_-16px_#1f1a1433] [transform:translate(0,60px)]"
        data-ms-id="panel"
        aria-hidden="true"
      />
      <div
        className="absolute left-[160px] top-[540px] w-[540px] h-[220px] box-border [--ms-draw:0]"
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
        className="absolute left-[152px] top-[732px] w-[16px] h-[16px] box-border bg-[#2c5cff] rounded-[50%] border-[3px] border-solid border-[#ffffff] [transform:translate(0,0)]"
        data-ms-id="chart-dot"
        aria-hidden="true"
      />
      <div
        className="absolute left-[960px] top-[540px] w-[240px] h-[240px] box-border bg-[#2a52be] rounded-[50%] opacity-0 [transform:scale(0.6)]"
        data-ms-id="badge"
        aria-hidden="true"
      />
      <p
        className="absolute left-[960px] top-[630px] w-[240px] h-[60px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[44px] font-extrabold leading-[1.1] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0"
        data-ms-id="badge-label"
      >
        New
      </p>
    </section>
  );
}
