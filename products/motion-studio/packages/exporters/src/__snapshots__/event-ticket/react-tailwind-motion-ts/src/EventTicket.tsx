import { stagger, useAnimate } from "motion/react";
import { useEffect } from "react";

// Blend colours in sRGB, as the editor previews them. Motion's default blends in linear light.
function mixSrgb(from: string, to: string) {
  const parse = (color: string): number[] => {
    if (color.startsWith("#")) {
      const hex =
        color.length === 4
          ? [...color.slice(1)].map((d) => d + d).join("")
          : color.slice(1);
      const at = (i: number) => parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      return [at(0), at(1), at(2), hex.length === 8 ? at(3) / 255 : 1];
    }
    const [r = 0, g = 0, b = 0, a = 1] = color.match(/[\d.]+/g)!.map(Number);
    return [r, g, b, a];
  };
  const a = parse(from);
  const b = parse(to);
  return (p: number) => {
    const [r, g, bl, al] = a.map((value, i) => value + (b[i] - value) * p);
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)}, ${al})`;
  };
}

export default function EventTicket() {
  const [scope, animate] = useAnimate();

  useEffect(() => {
    const el = (id: string) => `[data-ms-id="${id}"]`;
    // A split text animates its letters or words, in reading order.
    const pieces = (id: string) => `[data-ms-id="${id}"] [data-ms-piece]`;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // useAnimate scopes selectors to this component.
    const timeline = animate([
      [
        el("glow"),
        { scale: [0.6, 1] },
        { at: 0, duration: 1.2, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("glow"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.8, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("ticket"),
        { y: [120, 0] },
        { at: 0, duration: 0.8, ease: [0.16, 1, 0.3, 1] },
      ],
      [
        el("ticket"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.4, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("ticket"),
        { rotate: [4, -4] },
        { at: 0, duration: 0.9, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("title"),
        { y: [16, 16, 0] },
        {
          at: 0,
          duration: 0.8,
          times: [0, 0.375, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        pieces("title"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.6,
          times: [0, 0.5, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
          delay: stagger(0.04),
        },
      ],
      [
        el("eyebrow"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.7,
          times: [0, 0.571429, 1],
          ease: ["linear", "linear"],
        },
      ],
      [
        el("seat"),
        { scale: [0, 0, 1] },
        {
          at: 0,
          duration: 1,
          times: [0, 0.7, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("seat"),
        { backgroundColor: ["#241b3d", "#241b3d", "#ff6a3d"] },
        {
          at: 0,
          duration: 1.4,
          times: [0, 0.714286, 1],
          ease: ["linear", [0.42, 0, 0.58, 1]],
          mixer: mixSrgb,
        },
      ],
      [
        el("seat-label"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 1.05,
          times: [0, 0.809524, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      { name: "Landed", at: 0.9 }, // Marker
    ]);

    // Respect reduced motion: show the finished state without animating.
    if (reduced) timeline.complete();
    return () => timeline.stop();
  }, [animate]);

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
        className="absolute left-[860px] top-[40px] w-[520px] h-[520px] box-border bg-[radial-gradient(circle,#ff9a5a99_0%,#ff9a5a00_70%)] rounded-[50%] [filter:blur(24px)] mix-blend-screen opacity-0 [transform:scale(0.6)]"
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div
        className="absolute left-[420px] top-[210px] w-[600px] h-[480px] box-border opacity-0 [transform:translate(0,120px)_rotate(4deg)]"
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
          className="absolute left-0 top-[48px] w-[600px] h-[24px] box-border m-0 max-w-none text-[#8a6f52] [font-family:ui-monospace,'Cascadia_Code','Source_Code_Pro',Menlo,Consolas,'DejaVu_Sans_Mono',monospace] text-[18px] font-bold leading-[1.1] tracking-[0.3em] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual uppercase opacity-0"
          data-ms-id="eyebrow"
        >
          Admit one
        </p>
        <p
          className="absolute left-[40px] top-[96px] w-[520px] h-[180px] box-border text-shadow-[0_3px_0_#ffb38a] m-0 max-w-none text-[#241b3d] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[88px] font-bold leading-[0.95] tracking-[-0.02em] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual [transform:translate(0,16px)]"
          data-ms-id="title"
        >
          <span className="sr-only">{"Night\nGarden"}</span>
          <span aria-hidden="true">
            <span className="inline-block whitespace-nowrap">
              <span
                className="inline-block opacity-0"
                data-ms-id="title__0"
                data-ms-piece
              >
                N
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__1"
                data-ms-piece
              >
                i
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__2"
                data-ms-piece
              >
                g
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__3"
                data-ms-piece
              >
                h
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__4"
                data-ms-piece
              >
                t
              </span>
            </span>
            {"\n"}
            <span className="inline-block whitespace-nowrap">
              <span
                className="inline-block opacity-0"
                data-ms-id="title__5"
                data-ms-piece
              >
                G
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__6"
                data-ms-piece
              >
                a
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__7"
                data-ms-piece
              >
                r
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__8"
                data-ms-piece
              >
                d
              </span>
              <span
                className="inline-block opacity-0"
                data-ms-id="title__9"
                data-ms-piece
              >
                e
              </span>
              <span
                className="inline-block opacity-0"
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
          className="absolute left-[220px] top-[408px] w-[160px] h-[48px] box-border bg-[#241b3d] rounded-[24px] shadow-[inset_0_-3px_0_0_#00000033] [backdrop-filter:blur(6px)] [transform:scale(0)]"
          data-ms-id="seat"
          aria-hidden="true"
        />
        <p
          className="absolute left-[220px] top-[408px] w-[160px] h-[48px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-bold leading-[1.1] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual flex flex-col justify-center opacity-0"
          data-ms-id="seat-label"
        >
          Seat 12A
        </p>
      </div>
    </section>
  );
}
