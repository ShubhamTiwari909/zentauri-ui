import { useEffect, useRef } from "react";

// The browser's own animation engine, the Web Animations API: there is nothing to install.

/** One layer's animation: it holds its first and last keyframes before and after it plays. */
const animate = (
  target: Element,
  keyframes: Keyframe[],
  length: number,
  delay = 0,
  composite: CompositeOperation = "replace",
) =>
  target.animate(keyframes, {
    duration: length,
    delay,
    fill: "both",
    composite,
  });

/**
 * A timeline: its layers' animations, paused, each padded to the timeline's length so they
 * play, reverse and seek as one.
 */
function group(duration: number, animations: Animation[]) {
  for (const animation of animations) {
    const { delay = 0, duration: length = 0 } = animation.effect!.getTiming();
    animation.effect!.updateTiming({
      endDelay: duration - Number(delay) - Number(length),
    });
    animation.pause();
  }
  return {
    duration,
    get time() {
      return Number(animations[0]?.currentTime ?? 0);
    },
    get rate() {
      return animations[0]?.playbackRate ?? 1;
    },
    seek(time: number) {
      for (const animation of animations) animation.currentTime = time;
    },
    play(rate = 1) {
      for (const animation of animations) {
        animation.playbackRate = rate;
        animation.play();
      }
    },
    pause() {
      for (const animation of animations) animation.pause();
    },
    cancel() {
      for (const animation of animations) animation.cancel();
    },
  };
}

type Timeline = ReturnType<typeof group>;

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = group(1400, [
    animate(
      el("glow"),
      [
        { offset: 0, scale: 0.6, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, scale: 1 },
      ],
      1200,
    ),
    animate(
      el("glow"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      800,
    ),
    animate(
      el("ticket"),
      [
        {
          offset: 0,
          translate: "0px 120px",
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      800,
      0,
      "add",
    ),
    animate(
      el("ticket"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      400,
    ),
    animate(
      el("ticket"),
      [
        { offset: 0, rotate: "4deg", easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, rotate: "-4deg" },
      ],
      900,
    ),
    animate(
      el("title"),
      [
        { offset: 0, translate: "0px 16px" },
        {
          offset: 0.375,
          translate: "0px 16px",
          easing: "cubic-bezier(0, 0, 0.58, 1)",
        },
        { offset: 1, translate: "0px 0px" },
      ],
      800,
      0,
      "add",
    ),
    ...[
      "title__0",
      "title__1",
      "title__2",
      "title__3",
      "title__4",
      "title__5",
      "title__6",
      "title__7",
      "title__8",
      "title__9",
      "title__10",
    ].map((id, i) =>
      animate(
        el(id),
        [
          { offset: 0, opacity: 0 },
          { offset: 0.5, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
          { offset: 1, opacity: 1 },
        ],
        600,
        [0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400][i],
      ),
    ),
    animate(
      el("eyebrow"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.571429, opacity: 0 },
        { offset: 1, opacity: 1 },
      ],
      700,
    ),
    animate(
      el("seat"),
      [
        { offset: 0, scale: 0 },
        { offset: 0.7, scale: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, scale: 1 },
      ],
      1000,
    ),
    animate(
      el("seat"),
      [
        { offset: 0, backgroundColor: "#241b3d" },
        {
          offset: 0.714286,
          backgroundColor: "#241b3d",
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, backgroundColor: "#ff6a3d" },
      ],
      1400,
    ),
    animate(
      el("seat-label"),
      [
        { offset: 0, opacity: 0 },
        { offset: 0.809524, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      1050,
    ),
  ]);

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.seek(timeline.duration);
  } else {
    timeline.play();
  }

  // Stop the animation: the elements go back to their own styles.
  return () => {
    timeline.cancel();
  };
}

export default function EventTicket() {
  const scope = useRef<HTMLElement>(null);

  // Plays once the stage is on the page; the function play() returns stops it on unmount.
  useEffect(() => play(scope.current!), []);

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
