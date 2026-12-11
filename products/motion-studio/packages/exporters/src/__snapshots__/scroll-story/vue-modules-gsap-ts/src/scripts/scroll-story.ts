import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(CustomEase, ScrollTrigger);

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

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
export function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  // A staggered group animates its layers, in stacking order.
  const kids = (id: string) => [...el(id).children];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let timeline!: gsap.core.Timeline;
  let chart!: gsap.core.Timeline;
  let badge!: gsap.core.Timeline;

  // A context records every style GSAP sets, so stopping can remove them all.
  const context = gsap.context(() => {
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

    timeline = gsap.timeline({ paused: true });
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
    chart = gsap.timeline({ paused: true });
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
            0, 16.77, 33.54, 50.32, 67.09, 83.86, 101.87, 120.6, 139.33, 158.06,
            176.79, 191.89, 206.23, 220.57, 234.91, 249.25, 263.59, 280.35,
            299.08, 317.81, 336.54, 355.27, 371.32, 386.47, 401.61, 416.76,
            431.9, 447.05, 465.08, 483.81, 502.54, 521.27, 540,
          ],
          y: [
            0, -9.32, -18.64, -27.95, -37.27, -46.59, -47.36, -43.2, -39.04,
            -34.87, -30.71, -40.57, -53.31, -66.06, -78.81, -91.55, -104.3,
            -107.7, -103.54, -99.37, -95.21, -91.05, -98.81, -110.59, -122.37,
            -134.15, -145.93, -157.7, -156.65, -152.49, -148.32, -144.16, -140,
          ],
          easeEach: "none",
        },
        duration: 0.8,
        ease: "none",
      },
      0.2,
    );

    // "Badge label" in view: plays while it's in view, back when it leaves.
    badge = gsap.timeline({ paused: true });
    badge.fromTo(
      el("badge"),
      { scale: 0.6 },
      { scale: 1, duration: 0.7, ease: ease.spring2, immediateRender: false },
      0,
    );
    badge.fromTo(
      el("badge"),
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: ease.easeOut, immediateRender: false },
      0,
    );
    badge.fromTo(
      el("badge-label"),
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: ease.easeOut, immediateRender: false },
      0.15,
    );
  });

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.progress(1);
  } else {
    timeline.play();
  }

  // Interactions. Under reduced motion they jump to their end or start instead of animating.
  const forward = (tl: gsap.core.Timeline) =>
    reduced ? tl.progress(1).pause() : tl.play();
  const back = (tl: gsap.core.Timeline) =>
    reduced ? tl.progress(0).pause() : tl.reverse();
  // ScrollTrigger plays these as the page scrolls; adding them to the context lets destroy() remove them.
  context.add(() => {
    if (reduced) {
      chart.progress(1);
    } else {
      ScrollTrigger.create({
        trigger: el("chart"),
        start: "0% 100%",
        end: "50% 50%",
        animation: chart,
        scrub: true,
      });
    }
    ScrollTrigger.create({
      trigger: el("badge-label"),
      start: "0% 85%",
      end: "100% 15%",
      onEnter: () => forward(badge),
      onEnterBack: () => forward(badge),
      onLeave: () => back(badge),
      onLeaveBack: () => back(badge),
    });
  });

  // Stop the animations, remove every style they set and everything that plays them.
  return () => {
    context.revert();
  };
}
