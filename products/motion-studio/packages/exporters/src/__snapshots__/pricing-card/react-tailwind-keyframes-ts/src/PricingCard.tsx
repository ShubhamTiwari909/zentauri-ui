import { useEffect, useRef } from "react";
import "./PricingCard.animation.css";

// The stylesheet plays the load animation by itself. This script plays the rest: each
// triggered timeline's CSS animations wait paused, and it plays them as one.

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
  /** A timeline's CSS animations, found by the name their @keyframes share. */
  const animationsOf = (prefix: string) =>
    stage
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName.startsWith(prefix),
      );

  // Hover on "Plan card": plays on enter, reverses on leave.
  const lift = group(600, animationsOf("ms-pricing-card-lift-"));

  // Click on "Choose plan": each click plays it forward, then back.
  const choose = group(700, animationsOf("ms-pricing-card-choose-"));

  // Interactions. Under reduced motion they jump to their end or start instead of animating.
  const forward = (timeline: Timeline) => {
    if (reduced) timeline.seek(timeline.duration);
    else if (timeline.time < timeline.duration || timeline.rate < 0)
      timeline.play(1);
  };
  const back = (timeline: Timeline) => {
    if (reduced) timeline.seek(0);
    else if (timeline.time > 0) timeline.play(-1);
  };
  const toggle = (timeline: Timeline) =>
    timeline.rate > 0 && timeline.time > 0 ? back(timeline) : forward(timeline);
  const listeners = new AbortController();
  const on = (id: string, type: string, handler: (event: Event) => void) =>
    el(id).addEventListener(type, handler, { signal: listeners.signal });
  // A clickable layer is a button: Enter and Space press it too.
  const onPress = (id: string, handler: () => void) => {
    on(id, "click", handler);
    on(id, "keydown", (event) => {
      const { key } = event as KeyboardEvent;
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        handler();
      }
    });
  };

  on("plan", "pointerenter", () => forward(lift));
  on("plan", "pointerleave", () => back(lift));
  onPress("button", () => toggle(choose));

  // Stop playing the triggered timelines: remove what plays them. The stylesheet keeps the rest.
  return () => {
    listeners.abort();
  };
}

export default function PricingCard() {
  const scope = useRef<HTMLElement>(null);

  // The stylesheet plays the load animation; play() plays the triggered timelines.
  useEffect(() => play(scope.current!), []);

  return (
    <section
      ref={scope}
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="pricing-card"
      aria-label="Pricing card"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#efe9df]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[470px] top-[120px] w-[500px] h-[660px] box-border bg-[radial-gradient(circle,#ff9a5a66_0%,#ff9a5a00_70%)] rounded-[50%]"
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div
        className="absolute left-[520px] top-[170px] w-[400px] h-[560px] box-border"
        data-ms-id="plan"
      >
        <div
          className="absolute left-0 top-0 w-[400px] h-[560px] box-border bg-[#ffffff] rounded-[28px] shadow-[0_24px_48px_-16px_#2b1d0f33]"
          data-ms-id="surface"
          aria-hidden="true"
        />
        <p
          className="absolute left-[40px] top-[40px] w-[320px] h-[20px] box-border m-0 max-w-none text-[#8a6f52] [font-family:ui-monospace,'Cascadia_Code','Source_Code_Pro',Menlo,Consolas,'DejaVu_Sans_Mono',monospace] text-[14px] font-bold leading-[1.1] tracking-[0.24em] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="eyebrow"
        >
          STUDIO
        </p>
        <p
          className="absolute left-[40px] top-[68px] w-[320px] h-[56px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[44px] font-bold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="title"
        >
          Studio plan
        </p>
        <p
          className="absolute left-[40px] top-[128px] w-[320px] h-[30px] box-border m-0 max-w-none text-[#5b5348] [font-family:ui-sans-serif,system-ui,sans-serif] text-[22px] font-medium leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="price"
        >
          $24 / month
        </p>
        <div
          className="absolute left-[40px] top-[196px] w-[320px] h-[128px] box-border"
          data-ms-id="features"
        >
          <p
            className="absolute left-0 top-0 w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="feature-projects"
          >
            {"✓  Unlimited projects"}
          </p>
          <p
            className="absolute left-0 top-[48px] w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="feature-exports"
          >
            {"✓  Every export target"}
          </p>
          <p
            className="absolute left-0 top-[96px] w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="feature-motion"
          >
            {"✓  Springs, stagger and triggers"}
          </p>
        </div>
        <div
          className="absolute left-[40px] top-[456px] w-[320px] h-[64px] box-border cursor-pointer"
          data-ms-id="button"
          role="button"
          tabIndex={0}
          aria-label="Choose plan"
        >
          <div
            className="absolute left-0 top-0 w-[320px] h-[64px] box-border bg-[#1f1a14] rounded-[32px]"
            data-ms-id="button-surface"
            aria-hidden="true"
          />
          <p
            className="absolute left-0 top-0 w-[320px] h-[64px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-bold leading-[3.2] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="button-label"
          >
            Choose plan
          </p>
          <div
            className="absolute left-[268px] top-[20px] w-[24px] h-[24px] box-border bg-[#ffffff] rounded-[50%]"
            data-ms-id="check"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
