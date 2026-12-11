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

export default function ProductCard() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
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

      const timeline = gsap.timeline();
      timeline.fromTo(
        el("card"),
        { y: 80 },
        { y: 0, duration: 0.7, ease: ease.curve1, immediateRender: false },
        0,
      );
      timeline.fromTo(
        el("card"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.4,
          ease: ease.easeOut,
          immediateRender: false,
        },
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
        {
          opacity: 1,
          duration: 0.5,
          ease: ease.easeOut,
          immediateRender: false,
        },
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
        {
          opacity: 1,
          duration: 0.4,
          ease: ease.easeOut,
          immediateRender: false,
        },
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
        {
          scale: 1,
          duration: 0.2,
          ease: ease.easeInOut,
          immediateRender: false,
        },
        0.9,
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
      data-ms-stage="product-card"
      aria-label="Product card"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#eef1f6]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[460px] top-[140px] w-[520px] h-[620px] box-border bg-[#ffffff] rounded-[24px]"
        data-ms-id="card"
        aria-hidden="true"
      />
      <img
        className="absolute left-[492px] top-[172px] w-[456px] h-[300px] box-border rounded-[16px] object-cover object-[50%_65%] [filter:brightness(1.05)_saturate(1.15)_grayscale(var(--ms-grayscale,0))]"
        data-ms-id="photo"
        src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20400%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22sky%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23c9d6ff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23eef1f6%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22600%22%20height%3D%22400%22%20fill%3D%22url(%23sky)%22%2F%3E%3Cellipse%20cx%3D%22300%22%20cy%3D%22318%22%20rx%3D%22190%22%20ry%3D%2218%22%20fill%3D%22%2310131a%22%20opacity%3D%22.12%22%2F%3E%3Cpath%20d%3D%22M120%20290C130%20240%20170%20200%20230%20190L300%20150C330%20135%20360%20150%20370%20175L380%20205C430%20215%20470%20235%20480%20270L482%20300H120Z%22%20fill%3D%22%232c5cff%22%2F%3E%3Cpath%20d%3D%22M118%20296H484L478%20312C380%20318%20220%20318%20124%20312Z%22%20fill%3D%22%2310131a%22%2F%3E%3Cpath%20d%3D%22M300%20150L318%20196M330%20144L344%20190%22%20stroke%3D%22%23fff%22%20stroke-width%3D%228%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E"
        alt="A blue trail running shoe on a pale blue background"
      />
      <p
        className="absolute left-[492px] top-[504px] w-[360px] h-[48px] box-border m-0 max-w-none text-[#10131a] [font-family:ui-sans-serif,system-ui,sans-serif] text-[40px] font-extrabold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="title"
      >
        Trail Runner 3
      </p>
      <p
        className="absolute left-[492px] top-[568px] w-[120px] h-[32px] box-border m-0 max-w-none text-[#8b93a5] [font-family:ui-sans-serif,system-ui,sans-serif] text-[22px] font-medium leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual line-through"
        data-ms-id="was-price"
      >
        $159
      </p>
      <div
        className="absolute left-[836px] top-[584px] w-[112px] h-[112px] box-border bg-[#ff5a3c] rounded-[50%]"
        data-ms-id="badge"
        aria-hidden="true"
      />
      <p
        className="absolute left-[852px] top-[622px] w-[80px] h-[36px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[28px] font-extrabold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="price"
      >
        $129
      </p>
    </section>
  );
}
