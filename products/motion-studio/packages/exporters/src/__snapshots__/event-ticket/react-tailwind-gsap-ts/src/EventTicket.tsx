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

export default function EventTicket() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      // A split text animates its letters or words, in reading order.
      const pieces = (id: string) => `[data-ms-id="${id}"] [data-ms-piece]`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Starting values, held until each track's first keyframe.
      gsap.set(el("glow"), { scale: 0.6, opacity: 0 });
      gsap.set(el("ticket"), { y: 120, opacity: 0, rotation: 4 });
      gsap.set(el("title"), { y: 16 });
      gsap.set(el("title__0"), { opacity: 0 });
      gsap.set(el("title__1"), { opacity: 0 });
      gsap.set(el("title__2"), { opacity: 0 });
      gsap.set(el("title__3"), { opacity: 0 });
      gsap.set(el("title__4"), { opacity: 0 });
      gsap.set(el("title__5"), { opacity: 0 });
      gsap.set(el("title__6"), { opacity: 0 });
      gsap.set(el("title__7"), { opacity: 0 });
      gsap.set(el("title__8"), { opacity: 0 });
      gsap.set(el("title__9"), { opacity: 0 });
      gsap.set(el("title__10"), { opacity: 0 });
      gsap.set(el("eyebrow"), { opacity: 0 });
      gsap.set(el("seat"), { scale: 0, backgroundColor: "#241b3d" });
      gsap.set(el("seat-label"), { opacity: 0 });

      const timeline = gsap.timeline();
      timeline.fromTo(
        el("glow"),
        { scale: 0.6 },
        { scale: 1, duration: 1.2, ease: ease.easeOut, immediateRender: false },
        0,
      );
      timeline.fromTo(
        el("glow"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.8,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0,
      );
      timeline.fromTo(
        el("ticket"),
        { y: 120 },
        { y: 0, duration: 0.8, ease: ease.curve1, immediateRender: false },
        0,
      );
      timeline.fromTo(
        el("ticket"),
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
        el("ticket"),
        { rotation: 4 },
        {
          rotation: -4,
          duration: 0.9,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0,
      );
      timeline.fromTo(
        el("title"),
        { y: 16 },
        { y: 0, duration: 0.5, ease: ease.easeOut, immediateRender: false },
        0.3,
      );
      timeline.fromTo(
        pieces("title"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.3,
          ease: ease.easeOut,
          immediateRender: false,
          stagger: 0.04,
        },
        0.3,
      );
      timeline.fromTo(
        el("eyebrow"),
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: "none", immediateRender: false },
        0.4,
      );
      timeline.fromTo(
        el("seat"),
        { scale: 0 },
        { scale: 1, duration: 0.3, ease: ease.easeOut, immediateRender: false },
        0.7,
      );
      timeline.fromTo(
        el("seat-label"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.2,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0.85,
      );
      timeline.fromTo(
        el("seat"),
        { backgroundColor: "#241b3d" },
        {
          backgroundColor: "#ff6a3d",
          duration: 0.4,
          ease: ease.easeInOut,
          immediateRender: false,
        },
        1,
      );
      // Markers from the editor, so you can seek or play to them by name.
      timeline.addLabel("Landed", 0.9);

      // Respect reduced motion: show the finished state without animating.
      if (reduced) timeline.progress(1);
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="event-ticket"
      aria-label="Event ticket"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#1d1b3a] bg-[linear-gradient(135deg,#1d1b3a_0%,#3b2f6b_100%)]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[860px] top-[40px] w-[520px] h-[520px] box-border bg-[radial-gradient(circle,#ff9a5a99_0%,#ff9a5a00_70%)] rounded-[50%] [filter:blur(24px)] mix-blend-screen"
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div
        className="absolute left-[420px] top-[210px] w-[600px] h-[480px] box-border"
        data-ms-id="ticket"
      >
        <div
          className="absolute left-0 top-0 w-[600px] h-[480px] box-border bg-[#fff8ef] rounded-[32px_32px_12px_12px] [border-width:2px_2px_2px_10px] border-solid [border-color:#e8dccb_#e8dccb_#e8dccb_#ff8a5c] [outline:2px_dashed_#ffffff66] outline-offset-[8px] shadow-[0_24px_48px_-12px_#0b0a1a66]"
          data-ms-id="stub"
          aria-hidden="true"
        />
        <div
          className="absolute left-[32px] top-[330px] w-[536px] h-[4px] box-border border-[2px] border-dashed border-[#c9b8a3]"
          data-ms-id="perforation"
          aria-hidden="true"
        />
        <p
          className="absolute left-0 top-[48px] w-[600px] h-[24px] box-border m-0 max-w-none text-[#8a6f52] [font-family:ui-monospace,'Cascadia_Code','Source_Code_Pro',Menlo,Consolas,'DejaVu_Sans_Mono',monospace] text-[18px] font-bold leading-[1.1] tracking-[0.3em] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual uppercase"
          data-ms-id="eyebrow"
        >
          Admit one
        </p>
        <p
          className="absolute left-[40px] top-[96px] w-[520px] h-[180px] box-border text-shadow-[0_3px_0_#ffb38a] m-0 max-w-none text-[#241b3d] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[88px] font-bold leading-[0.95] tracking-[-0.02em] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="title"
        >
          <span className="sr-only">{"Night\nGarden"}</span>
          <span aria-hidden="true">
            <span className="inline-block whitespace-nowrap">
              <span
                className="inline-block"
                data-ms-id="title__0"
                data-ms-piece
              >
                N
              </span>
              <span
                className="inline-block"
                data-ms-id="title__1"
                data-ms-piece
              >
                i
              </span>
              <span
                className="inline-block"
                data-ms-id="title__2"
                data-ms-piece
              >
                g
              </span>
              <span
                className="inline-block"
                data-ms-id="title__3"
                data-ms-piece
              >
                h
              </span>
              <span
                className="inline-block"
                data-ms-id="title__4"
                data-ms-piece
              >
                t
              </span>
            </span>
            {"\n"}
            <span className="inline-block whitespace-nowrap">
              <span
                className="inline-block"
                data-ms-id="title__5"
                data-ms-piece
              >
                G
              </span>
              <span
                className="inline-block"
                data-ms-id="title__6"
                data-ms-piece
              >
                a
              </span>
              <span
                className="inline-block"
                data-ms-id="title__7"
                data-ms-piece
              >
                r
              </span>
              <span
                className="inline-block"
                data-ms-id="title__8"
                data-ms-piece
              >
                d
              </span>
              <span
                className="inline-block"
                data-ms-id="title__9"
                data-ms-piece
              >
                e
              </span>
              <span
                className="inline-block"
                data-ms-id="title__10"
                data-ms-piece
              >
                n
              </span>
            </span>
          </span>
        </p>
        <p
          className="absolute left-[40px] top-[360px] w-[520px] h-[32px] box-border m-0 max-w-none text-[#5b4a6b] [font-family:Avenir,Montserrat,Corbel,'URW_Gothic',source-sans-pro,sans-serif] text-[24px] font-medium leading-[1.1] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual italic"
          data-ms-id="details"
        >
          Sat 14 Feb · Gate 3
        </p>
        <div
          className="absolute left-[220px] top-[408px] w-[160px] h-[48px] box-border bg-[#241b3dcc] rounded-[24px] shadow-[inset_0_-3px_0_0_#00000033] [backdrop-filter:blur(6px)]"
          data-ms-id="seat"
          aria-hidden="true"
        />
        <p
          className="absolute left-[220px] top-[408px] w-[160px] h-[48px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-bold leading-[1.1] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual flex flex-col justify-center"
          data-ms-id="seat-label"
        >
          Seat 12A
        </p>
      </div>
    </section>
  );
}
