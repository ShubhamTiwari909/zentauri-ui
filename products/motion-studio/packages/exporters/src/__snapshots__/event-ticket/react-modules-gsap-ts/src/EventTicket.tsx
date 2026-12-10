import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useRef } from "react";
import styles from "./EventTicket.module.css";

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
