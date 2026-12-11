import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(CustomEase);

// Cubic-bezier curves, the same ones the editor previews.
const ease = {
  easeIn: CustomEase.create("easeIn", "M0,0 C0.42,0 1,1 1,1", { precision: 2 }),
  easeInOut: CustomEase.create("easeInOut", "M0,0 C0.42,0 0.58,1 1,1", {
    precision: 2,
  }),
  easeOut: CustomEase.create("easeOut", "M0,0 C0,0 0.58,1 1,1", {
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
    gsap.set(el("dot-1"), { y: 0 });
    gsap.set(el("dot-2"), { y: 0, backgroundColor: "#7c8cff" });
    gsap.set(el("dot-3"), { y: 0, scale: 1 });
    gsap.set(el("label"), { opacity: 0.4 });

    timeline = gsap.timeline({ paused: true });
    timeline.fromTo(
      el("dot-1"),
      { y: 0 },
      { y: -40, duration: 0.3, ease: ease.easeOut, immediateRender: false },
      0,
    );
    timeline.fromTo(
      el("label"),
      { opacity: 0.4 },
      {
        opacity: 1,
        duration: 0.6,
        ease: ease.easeInOut,
        immediateRender: false,
      },
      0,
    );
    timeline.fromTo(
      el("dot-2"),
      { y: 0 },
      { y: -40, duration: 0.3, ease: ease.easeOut, immediateRender: false },
      0.15,
    );
    timeline.fromTo(
      el("dot-2"),
      { backgroundColor: "#7c8cff" },
      {
        backgroundColor: "#ff7ab6",
        duration: 0.3,
        ease: ease.easeInOut,
        immediateRender: false,
      },
      0.15,
    );
    timeline.fromTo(
      el("dot-1"),
      { y: -40 },
      { y: 0, duration: 0.3, ease: ease.easeIn, immediateRender: false },
      0.3,
    );
    timeline.fromTo(
      el("dot-3"),
      { y: 0 },
      { y: -40, duration: 0.3, ease: ease.easeOut, immediateRender: false },
      0.3,
    );
    timeline.fromTo(
      el("dot-3"),
      { scale: 1 },
      {
        scale: 1.25,
        duration: 0.3,
        ease: ease.easeOut,
        immediateRender: false,
      },
      0.3,
    );
    timeline.fromTo(
      el("dot-2"),
      { y: -40 },
      { y: 0, duration: 0.3, ease: ease.easeIn, immediateRender: false },
      0.45,
    );
    timeline.fromTo(
      el("dot-2"),
      { backgroundColor: "#ff7ab6" },
      {
        backgroundColor: "#7c8cff",
        duration: 0.3,
        ease: ease.easeInOut,
        immediateRender: false,
      },
      0.45,
    );
    timeline.fromTo(
      el("dot-3"),
      { y: -40 },
      { y: 0, duration: 0.3, ease: ease.easeIn, immediateRender: false },
      0.6,
    );
    timeline.fromTo(
      el("dot-3"),
      { scale: 1.25 },
      { scale: 1, duration: 0.3, ease: ease.easeIn, immediateRender: false },
      0.6,
    );
    timeline.fromTo(
      el("label"),
      { opacity: 1 },
      {
        opacity: 0.4,
        duration: 0.6,
        ease: ease.easeInOut,
        immediateRender: false,
      },
      0.6,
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
