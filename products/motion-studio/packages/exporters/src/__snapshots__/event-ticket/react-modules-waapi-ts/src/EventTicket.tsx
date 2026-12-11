import { useEffect, useRef } from "react";
import styles from "./EventTicket.module.css";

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
      className={styles["ms-event-ticket"]}
      data-ms-stage="event-ticket"
      aria-label="Event ticket"
    >
      <div
        className={styles["ms-event-ticket__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-event-ticket__glow"]}
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div className={styles["ms-event-ticket__ticket"]} data-ms-id="ticket">
        <div
          className={styles["ms-event-ticket__stub"]}
          data-ms-id="stub"
          aria-hidden="true"
        />
        <div
          className={styles["ms-event-ticket__perforation"]}
          data-ms-id="perforation"
          aria-hidden="true"
        />
        <p className={styles["ms-event-ticket__eyebrow"]} data-ms-id="eyebrow">
          Admit one
        </p>
        <p className={styles["ms-event-ticket__title"]} data-ms-id="title">
          <span className={styles["ms-event-ticket--sr"]}>
            {"Night\nGarden"}
          </span>
          <span aria-hidden="true">
            <span className={styles["ms-event-ticket--word"]}>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__0"
                data-ms-piece
              >
                N
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__1"
                data-ms-piece
              >
                i
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__2"
                data-ms-piece
              >
                g
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__3"
                data-ms-piece
              >
                h
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__4"
                data-ms-piece
              >
                t
              </span>
            </span>
            {"\n"}
            <span className={styles["ms-event-ticket--word"]}>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__5"
                data-ms-piece
              >
                G
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__6"
                data-ms-piece
              >
                a
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__7"
                data-ms-piece
              >
                r
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__8"
                data-ms-piece
              >
                d
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__9"
                data-ms-piece
              >
                e
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__10"
                data-ms-piece
              >
                n
              </span>
            </span>
          </span>
        </p>
        <p className={styles["ms-event-ticket__details"]} data-ms-id="details">
          Sat 14 Feb · Gate 3
        </p>
        <div
          className={styles["ms-event-ticket__seat"]}
          data-ms-id="seat"
          aria-hidden="true"
        />
        <p
          className={styles["ms-event-ticket__seat-label"]}
          data-ms-id="seat-label"
        >
          Seat 12A
        </p>
      </div>
    </section>
  );
}
