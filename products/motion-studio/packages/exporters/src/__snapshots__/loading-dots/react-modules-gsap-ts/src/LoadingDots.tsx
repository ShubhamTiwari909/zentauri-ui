import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useRef } from "react";
import styles from "./LoadingDots.module.css";

gsap.registerPlugin(useGSAP, CustomEase);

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

export default function LoadingDots() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Starting values, held until each track's first keyframe.
      gsap.set(el("dot-1"), { y: 0 });
      gsap.set(el("dot-2"), { y: 0, backgroundColor: "#7c8cff" });
      gsap.set(el("dot-3"), { y: 0, scale: 1 });
      gsap.set(el("label"), { opacity: 0.4 });

      const timeline = gsap.timeline();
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

      // Respect reduced motion: show the finished state without animating.
      if (reduced) timeline.progress(1);
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      className={styles["ms-loading-dots"]}
      data-ms-stage="loading-dots"
      aria-label="Loading dots"
    >
      <div
        className={styles["ms-loading-dots__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-loading-dots__dot-1"]}
        data-ms-id="dot-1"
        aria-hidden="true"
      />
      <div
        className={styles["ms-loading-dots__dot-2"]}
        data-ms-id="dot-2"
        aria-hidden="true"
      />
      <div
        className={styles["ms-loading-dots__dot-3"]}
        data-ms-id="dot-3"
        aria-hidden="true"
      />
      <p className={styles["ms-loading-dots__label"]} data-ms-id="label">
        Loading
      </p>
    </section>
  );
}
