import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger);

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

// Cubic-bezier curves and springs, the same ones the editor previews.
const ease = {
  easeInOut: CustomEase.create("easeInOut", "M0,0 C0.42,0 0.58,1 1,1", {
    precision: 2,
  }),
  easeOut: CustomEase.create("easeOut", "M0,0 C0,0 0.58,1 1,1", {
    precision: 2,
  }),
  spring1: spring(120, 16, 1, 0.8),
  spring2: spring(300, 15, 1, 0.7),
};

export default function ScrollStory() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      // A staggered group animates its layers, in stacking order.
      const kids = (id: string) => `[data-ms-id="${id}"] > *`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Starting values, held until each track's first keyframe.
      gsap.set(el("underline"), { "--ms-draw": 0 });
      gsap.set(el("icon-ring"), { "--ms-draw": 0 });
      gsap.set(el("icon-check"), { "--ms-draw": 0 });
      gsap.set(el("icon-star"), { "--ms-draw": 0 });
      gsap.set(el("panel"), { y: 60 });
      gsap.set(el("chart"), { "--ms-draw": 0 });
      gsap.set(el("chart-dot"), { x: 0, y: 0 });
      gsap.set(el("badge"), { scale: 0.6, opacity: 0 });
      gsap.set(el("badge-label"), { opacity: 0 });

      const timeline = gsap.timeline();
      timeline.fromTo(
        el("underline"),
        { "--ms-draw": 0 },
        {
          "--ms-draw": 1,
          duration: 0.9,
          ease: ease.easeInOut,
          immediateRender: false,
        },
        0.2,
      );
      timeline.fromTo(
        kids("icons"),
        { "--ms-draw": 0 },
        {
          "--ms-draw": 1,
          duration: 0.8,
          ease: ease.spring1,
          immediateRender: false,
          stagger: 0.15,
        },
        0.5,
      );

      // Scroll past "Chart line": its progress follows the page's scroll.
      const chart = gsap.timeline({ paused: true });
      chart.fromTo(
        el("panel"),
        { y: 60 },
        { y: 0, duration: 0.6, ease: ease.easeOut, immediateRender: false },
        0,
      );
      chart.fromTo(
        el("chart"),
        { "--ms-draw": 0 },
        { "--ms-draw": 1, duration: 0.8, ease: "none", immediateRender: false },
        0.2,
      );
      chart.to(
        el("chart-dot"),
        {
          keyframes: {
            x: [
              0, 16.77, 33.54, 50.32, 67.09, 83.86, 101.87, 120.6, 139.33,
              158.06, 176.79, 191.89, 206.23, 220.57, 234.91, 249.25, 263.59,
              280.35, 299.08, 317.81, 336.54, 355.27, 371.32, 386.47, 401.61,
              416.76, 431.9, 447.05, 465.08, 483.81, 502.54, 521.27, 540,
            ],
            y: [
              0, -9.32, -18.64, -27.95, -37.27, -46.59, -47.36, -43.2, -39.04,
              -34.87, -30.71, -40.57, -53.31, -66.06, -78.81, -91.55, -104.3,
              -107.7, -103.54, -99.37, -95.21, -91.05, -98.81, -110.59, -122.37,
              -134.15, -145.93, -157.7, -156.65, -152.49, -148.32, -144.16,
              -140,
            ],
            easeEach: "none",
          },
          duration: 0.8,
          ease: "none",
        },
        0.2,
      );

      // "Badge label" in view: plays while it's in view, back when it leaves.
      const badge = gsap.timeline({ paused: true });
      badge.fromTo(
        el("badge"),
        { scale: 0.6 },
        { scale: 1, duration: 0.7, ease: ease.spring2, immediateRender: false },
        0,
      );
      badge.fromTo(
        el("badge"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.3,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0,
      );
      badge.fromTo(
        el("badge-label"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.3,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0.15,
      );

      // Respect reduced motion: show the finished state without animating.
      if (reduced) timeline.progress(1);

      const node = (id: string) =>
        scope.current!.querySelector<HTMLElement>(el(id))!;
      // Interactions. Under reduced motion they jump to their end or start instead of animating.
      const forward = (tl: gsap.core.Timeline) =>
        reduced ? tl.progress(1).pause() : tl.play();
      const back = (tl: gsap.core.Timeline) =>
        reduced ? tl.progress(0).pause() : tl.reverse();
      // ScrollTrigger plays these as the page scrolls; useGSAP removes them on unmount.
      if (reduced) {
        chart.progress(1);
      } else {
        ScrollTrigger.create({
          trigger: node("chart"),
          start: "0% 100%",
          end: "50% 50%",
          animation: chart,
          scrub: true,
        });
      }
      ScrollTrigger.create({
        trigger: node("badge-label"),
        start: "0% 85%",
        end: "100% 15%",
        onEnter: () => forward(badge),
        onEnterBack: () => forward(badge),
        onLeave: () => back(badge),
        onLeaveBack: () => back(badge),
      });
    },
    { scope },
  );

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
