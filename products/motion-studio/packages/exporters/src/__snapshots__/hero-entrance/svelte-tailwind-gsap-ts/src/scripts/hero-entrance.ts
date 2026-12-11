import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(CustomEase);

// Cubic-bezier curves, the same ones the editor previews.
const ease = {
  easeInOut: CustomEase.create("easeInOut", "M0,0 C0.42,0 0.58,1 1,1", {
    precision: 2,
  }),
  easeOut: CustomEase.create("easeOut", "M0,0 C0,0 0.58,1 1,1", {
    precision: 2,
  }),
  curve1: CustomEase.create("curve1", "M0,0 C0.16,1 0.3,1 1,1", {
    precision: 2,
  }),
};

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
export function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let timeline!: gsap.core.Timeline;

  // A context records every style GSAP sets, so stopping can remove them all.
  const context = gsap.context(() => {
    // Starting values, held until each track's first keyframe.
    gsap.set(el("orb"), { scale: 0.6, opacity: 0 });
    gsap.set(el("eyebrow"), { opacity: 0 });
    gsap.set(el("headline"), { opacity: 0, "--ms-blur": 12, y: 48 });
    gsap.set(el("cta"), { opacity: 0, backgroundColor: "#16130f" });

    timeline = gsap.timeline({ paused: true });
    timeline.fromTo(
      el("orb"),
      { scale: 0.6 },
      { scale: 1, duration: 1.2, ease: ease.curve1, immediateRender: false },
      0,
    );
    timeline.fromTo(
      el("orb"),
      { opacity: 0 },
      { opacity: 1, duration: 0.6, ease: ease.easeOut, immediateRender: false },
      0,
    );
    timeline.fromTo(
      el("eyebrow"),
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: ease.easeOut, immediateRender: false },
      0.15,
    );
    timeline.fromTo(
      el("headline"),
      { opacity: 0 },
      { opacity: 1, duration: 0.7, ease: ease.easeOut, immediateRender: false },
      0.25,
    );
    timeline.fromTo(
      el("headline"),
      { "--ms-blur": 12 },
      {
        "--ms-blur": 0,
        duration: 0.6,
        ease: ease.easeOut,
        immediateRender: false,
      },
      0.25,
    );
    timeline.fromTo(
      el("headline"),
      { y: 48 },
      { y: 0, duration: 0.8, ease: ease.curve1, immediateRender: false },
      0.25,
    );
    timeline.fromTo(
      el("cta"),
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: ease.easeOut, immediateRender: false },
      0.6,
    );
    timeline.fromTo(
      el("cta"),
      { backgroundColor: "#16130f" },
      {
        backgroundColor: "#ff6a3d",
        duration: 0.5,
        ease: ease.easeInOut,
        immediateRender: false,
      },
      1.1,
    );
  });

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.progress(1);
  } else {
    timeline.play();
  }

  // Stop the animation and remove every style it set.
  return () => {
    context.revert();
  };
}
