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
  easeIn: CustomEase.create("easeIn", "M0,0 C0.42,0 1,1 1,1", { precision: 2 }),
  easeInOut: CustomEase.create("easeInOut", "M0,0 C0.42,0 0.58,1 1,1", {
    precision: 2,
  }),
  easeOut: CustomEase.create("easeOut", "M0,0 C0,0 0.58,1 1,1", {
    precision: 2,
  }),
  spring1: spring(160, 14, 1, 1),
};

export default function ShapeShift() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      // A morphing path's outline is the d attribute of the <path> inside its layer.
      const shape = (id: string) => `[data-ms-id="${id}"] path`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Starting values, held until each track's first keyframe.
      gsap.set(el("blob"), { rotation: 0 });
      gsap.set(shape("blob"), {
        attr: {
          d: "M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z",
        },
      });
      gsap.set(el("caption-one"), { opacity: 0, y: 0 });
      gsap.set(shape("wave"), { attr: { d: "M 0 50 C 25 0, 75 100, 100 50" } });
      gsap.set(el("caption-two"), { opacity: 0 });
      gsap.set(el("progress"), { x: -1440 });

      const timeline = gsap.timeline();
      timeline.fromTo(
        el("caption-one"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.5,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0,
      );
      timeline.fromTo(
        shape("blob"),
        {
          attr: {
            d: "M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z",
          },
        },
        {
          attr: {
            d: "M 100 15 L 109.82 25.44 L 116.93 36.81 L 121.29 48.61 L 122.92 60.31 L 124.33 68.30 L 135.18 64.82 L 147.24 63.75 L 160.04 65.33 L 173.10 69.72 L 178.32 79.01 L 170.68 90.69 L 161.50 100 L 151.27 106.75 L 140.49 110.85 L 140.54 116.79 L 146.48 126.83 L 150.34 138.63 L 151.80 151.80 L 150.55 165.88 L 138.58 166.83 L 125.78 162.25 L 114.90 155.62 L 106.24 147.38 L 100 138 L 93.76 147.38 L 85.10 155.62 L 74.22 162.25 L 61.42 166.83 L 49.45 165.88 L 48.20 151.80 L 49.66 138.63 L 53.52 126.83 L 59.46 116.79 L 59.51 110.85 L 48.73 106.75 L 38.50 100 L 29.32 90.69 L 21.68 79.01 L 26.90 69.72 L 39.96 65.33 L 52.76 63.75 L 64.82 64.82 L 75.67 68.30 L 77.08 60.31 L 78.71 48.61 L 83.07 36.81 L 90.18 25.44 Z",
          },
          duration: 1,
          ease: ease.spring1,
          immediateRender: false,
        },
        0.2,
      );

      // Pinned: the animation stays at the top of the window for 2 windows of scroll while this plays.
      const story = gsap.timeline({ paused: true });
      story.fromTo(
        el("blob"),
        { rotation: 0 },
        {
          rotation: 45,
          duration: 1,
          ease: ease.easeInOut,
          immediateRender: false,
        },
        0,
      );
      story.fromTo(
        shape("wave"),
        { attr: { d: "M 0 50 C 25 0, 75 100, 100 50" } },
        {
          attr: { d: "M 0 50 C 25 100, 75 0, 100 50" },
          duration: 1,
          ease: ease.easeInOut,
          immediateRender: false,
        },
        0,
      );
      story.fromTo(
        el("progress"),
        { x: -1440 },
        { x: 0, duration: 1, ease: "none", immediateRender: false },
        0,
      );
      story.fromTo(
        el("caption-one"),
        { y: 0 },
        { y: -40, duration: 0.3, ease: ease.easeIn, immediateRender: false },
        0.3,
      );
      story.fromTo(
        el("caption-two"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.3,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0.4,
      );
      // Markers from the editor, so you can seek or play to them by name.
      story.addLabel("Halfway", 0.5);

      // Respect reduced motion: show the finished state without animating.
      if (reduced) timeline.progress(1);

      const node = (id: string) =>
        scope.current!.querySelector<HTMLElement>(el(id))!;
      // Interactions. Under reduced motion they jump to their end or start instead of animating.
      // ScrollTrigger plays these as the page scrolls; useGSAP removes them on unmount.
      if (reduced) {
        story.progress(1);
      } else {
        ScrollTrigger.create({
          trigger: scope.current!.parentElement!,
          start: "top top",
          end: "bottom bottom",
          animation: story,
          scrub: true,
        });
      }
    },
    { scope },
  );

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
