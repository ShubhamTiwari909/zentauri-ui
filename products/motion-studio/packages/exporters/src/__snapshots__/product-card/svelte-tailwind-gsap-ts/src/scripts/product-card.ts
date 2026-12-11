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
    gsap.set(el("card"), { y: 80, opacity: 0, rotation: -4 });
    gsap.set(el("photo"), {
      y: 80,
      rotation: -4,
      opacity: 0,
      "--ms-grayscale": 1,
    });
    gsap.set(el("title"), { x: -24, opacity: 0 });
    gsap.set(el("badge"), { scale: 0 });
    gsap.set(el("price"), { opacity: 0 });

    timeline = gsap.timeline({ paused: true });
    timeline.fromTo(
      el("card"),
      { y: 80 },
      { y: 0, duration: 0.7, ease: ease.curve1, immediateRender: false },
      0,
    );
    timeline.fromTo(
      el("card"),
      { opacity: 0 },
      { opacity: 1, duration: 0.4, ease: ease.easeOut, immediateRender: false },
      0,
    );
    timeline.fromTo(
      el("card"),
      { rotation: -4 },
      {
        rotation: 0,
        duration: 0.9,
        ease: ease.easeOut,
        immediateRender: false,
      },
      0,
    );
    timeline.fromTo(
      el("photo"),
      { y: 80 },
      { y: 0, duration: 0.7, ease: ease.curve1, immediateRender: false },
      0,
    );
    timeline.fromTo(
      el("photo"),
      { rotation: -4 },
      {
        rotation: 0,
        duration: 0.9,
        ease: ease.easeOut,
        immediateRender: false,
      },
      0,
    );
    timeline.fromTo(
      el("photo"),
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: ease.easeOut, immediateRender: false },
      0.2,
    );
    timeline.fromTo(
      el("photo"),
      { "--ms-grayscale": 1 },
      {
        "--ms-grayscale": 0,
        duration: 0.8,
        ease: ease.easeInOut,
        immediateRender: false,
      },
      0.2,
    );
    timeline.fromTo(
      el("title"),
      { x: -24 },
      { x: 0, duration: 0.5, ease: ease.easeOut, immediateRender: false },
      0.3,
    );
    timeline.fromTo(
      el("title"),
      { opacity: 0 },
      { opacity: 1, duration: 0.4, ease: ease.easeOut, immediateRender: false },
      0.3,
    );
    timeline.fromTo(
      el("badge"),
      { scale: 0 },
      {
        scale: 1.15,
        duration: 0.3,
        ease: ease.easeOut,
        immediateRender: false,
      },
      0.6,
    );
    timeline.fromTo(
      el("price"),
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.25,
        ease: ease.easeOut,
        immediateRender: false,
      },
      0.75,
    );
    timeline.fromTo(
      el("badge"),
      { scale: 1.15 },
      { scale: 1, duration: 0.2, ease: ease.easeInOut, immediateRender: false },
      0.9,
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
