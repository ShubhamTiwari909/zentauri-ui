import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useRef } from "react";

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
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="loading-dots"
      aria-label="Loading dots"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#10131a]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[612px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%]"
        data-ms-id="dot-1"
        aria-hidden="true"
      />
      <div
        className="absolute left-[696px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%]"
        data-ms-id="dot-2"
        aria-hidden="true"
      />
      <div
        className="absolute left-[780px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%]"
        data-ms-id="dot-3"
        aria-hidden="true"
      />
      <p
        className="absolute left-[668px] top-[520px] w-[104px] h-[32px] box-border m-0 max-w-none text-[#c9cdd8] [font-family:ui-sans-serif,system-ui,sans-serif] text-[24px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="label"
      >
        Loading
      </p>
    </section>
  );
}
