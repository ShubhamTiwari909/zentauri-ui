import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, CustomEase);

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

export default function HeroEntrance() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Starting values, held until each track's first keyframe.
      gsap.set(el("orb"), { scale: 0.6, opacity: 0 });
      gsap.set(el("eyebrow"), { opacity: 0 });
      gsap.set(el("headline"), { opacity: 0, "--ms-blur": 12, y: 48 });
      gsap.set(el("cta"), { opacity: 0, backgroundColor: "#16130f" });

      const timeline = gsap.timeline();
      timeline.fromTo(
        el("orb"),
        { scale: 0.6 },
        { scale: 1, duration: 1.2, ease: ease.curve1, immediateRender: false },
        0,
      );
      timeline.fromTo(
        el("orb"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.6,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0,
      );
      timeline.fromTo(
        el("eyebrow"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.5,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0.15,
      );
      timeline.fromTo(
        el("headline"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.7,
          ease: ease.easeOut,
          immediateRender: false,
        },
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
        {
          opacity: 1,
          duration: 0.5,
          ease: ease.easeOut,
          immediateRender: false,
        },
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

      // Respect reduced motion: show the finished state without animating.
      if (reduced) timeline.progress(1);
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="hero-entrance"
      aria-label="Hero entrance"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#f4f1ea]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[1010px] top-[200px] w-[330px] h-[330px] box-border bg-[#ff6a3d] rounded-[50%]"
        data-ms-id="orb"
        aria-hidden="true"
      />
      <p
        className="absolute left-[120px] top-[250px] w-[520px] h-[32px] box-border m-0 max-w-none text-[#5b5348] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="eyebrow"
      >
        New · Spring collection
      </p>
      <p
        className="absolute left-[120px] top-[296px] w-[860px] h-[120px] box-border m-0 max-w-none text-[#16130f] [font-family:ui-sans-serif,system-ui,sans-serif] text-[96px] font-extrabold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual [filter:blur(calc(var(--ms-blur,0)_*_1px))]"
        data-ms-id="headline"
      >
        Explore the world
      </p>
      <div
        className="absolute left-[120px] top-[468px] w-[220px] h-[64px] box-border bg-[#16130f] rounded-[32px]"
        data-ms-id="cta"
        aria-hidden="true"
      />
    </section>
  );
}
