import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useRef } from "react";
import styles from "./PricingCard.module.css";

gsap.registerPlugin(useGSAP, CustomEase);

// A damped spring from 0 to 1, starting at rest, as the editor previews it: Motion's
// stiffness, damping and mass, running in real time over a segment `duration` seconds long.
function spring(
  stiffness: number,
  damping: number,
  mass: number,
  duration: number,
) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const position = (t: number) => {
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      return (
        1 -
        Math.exp(-zeta * w0 * t) *
          (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t))
      );
    }
    if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    const root = w0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * w0 + root;
    const r2 = -zeta * w0 - root;
    return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
  };
  return (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : position(p * duration));
}

// Cubic-bezier curves and springs, the same ones the editor previews.
const ease = {
  easeInOut: CustomEase.create("easeInOut", "M0,0 C0.42,0 0.58,1 1,1", {
    precision: 2,
  }),
  easeOut: CustomEase.create("easeOut", "M0,0 C0,0 0.58,1 1,1", {
    precision: 2,
  }),
  spring1: spring(170, 18, 1, 0.9),
  spring2: spring(300, 22, 1, 0.6),
  spring3: spring(260, 20, 1, 0.6),
  spring4: spring(500, 14, 1, 0.6),
};

export default function PricingCard() {
  const scope = useRef<HTMLElement>(null);

  // useGSAP scopes selectors to this component and reverts every style on unmount.
  useGSAP(
    () => {
      const el = (id: string) => `[data-ms-id="${id}"]`;
      // A staggered group animates its layers, in stacking order.
      const kids = (id: string) => `[data-ms-id="${id}"] > *`;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Starting values, held until each track's first keyframe.
      gsap.set(el("plan"), { y: 60, opacity: 0, scale: 1 });
      gsap.set(el("feature-projects"), { opacity: 0, x: -16 });
      gsap.set(el("feature-exports"), { opacity: 0, x: -16 });
      gsap.set(el("feature-motion"), { opacity: 0, x: -16 });
      gsap.set(el("glow"), { opacity: 0 });
      gsap.set(el("button-surface"), { backgroundColor: "#1f1a14" });
      gsap.set(el("check"), { scale: 0 });

      const timeline = gsap.timeline();
      timeline.fromTo(
        el("plan"),
        { y: 60 },
        { y: 0, duration: 0.9, ease: ease.spring1, immediateRender: false },
        0,
      );
      timeline.fromTo(
        el("plan"),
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
        kids("features"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.3,
          ease: ease.easeOut,
          immediateRender: false,
          stagger: 0.09,
        },
        0.35,
      );
      timeline.fromTo(
        kids("features"),
        { x: -16 },
        {
          x: 0,
          duration: 0.6,
          ease: ease.spring2,
          immediateRender: false,
          stagger: 0.09,
        },
        0.35,
      );
      // Markers from the editor, so you can seek or play to them by name.
      timeline.addLabel("Settled", 0.9);

      // Hover on "Plan card": plays on enter, reverses on leave.
      const lift = gsap.timeline({ paused: true });
      lift.fromTo(
        el("plan"),
        { scale: 1 },
        {
          scale: 1.03,
          duration: 0.6,
          ease: ease.spring3,
          immediateRender: false,
        },
        0,
      );
      lift.fromTo(
        el("glow"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.3,
          ease: ease.easeOut,
          immediateRender: false,
        },
        0,
      );

      // Click on "Choose plan": each click plays it forward, then back.
      const choose = gsap.timeline({ paused: true });
      choose.fromTo(
        el("button-surface"),
        { backgroundColor: "#1f1a14" },
        {
          backgroundColor: "#2f9e6b",
          duration: 0.3,
          ease: ease.easeInOut,
          immediateRender: false,
        },
        0,
      );
      choose.fromTo(
        el("check"),
        { scale: 0 },
        { scale: 1, duration: 0.6, ease: ease.spring4, immediateRender: false },
        0.1,
      );

      // Respect reduced motion: show the finished state without animating.
      if (reduced) timeline.progress(1);

      const node = (id: string) =>
        scope.current!.querySelector<HTMLElement>(el(id))!;
      // Interactions. Under reduced motion they jump to their end or start instead of animating.
      const forward = (tl: gsap.core.Timeline) =>
        reduced ? tl.progress(1).pause() : tl.play();
      const back = (tl: gsap.core.Timeline) =>
        reduced ? tl.progress(0).pause() : tl.reverse();
      const toggle = (tl: gsap.core.Timeline) =>
        tl.progress() === 0 || tl.reversed() ? forward(tl) : back(tl);
      const listeners = new AbortController();
      const on = (id: string, type: string, handler: (event: Event) => void) =>
        node(id).addEventListener(type, handler, { signal: listeners.signal });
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

      return () => listeners.abort();
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      className={styles["ms-pricing-card"]}
      data-ms-stage="pricing-card"
      aria-label="Pricing card"
    >
      <div
        className={styles["ms-pricing-card__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-pricing-card__glow"]}
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div className={styles["ms-pricing-card__plan"]} data-ms-id="plan">
        <div
          className={styles["ms-pricing-card__surface"]}
          data-ms-id="surface"
          aria-hidden="true"
        />
        <p className={styles["ms-pricing-card__eyebrow"]} data-ms-id="eyebrow">
          STUDIO
        </p>
        <p className={styles["ms-pricing-card__title"]} data-ms-id="title">
          Studio plan
        </p>
        <p className={styles["ms-pricing-card__price"]} data-ms-id="price">
          $24 / month
        </p>
        <div
          className={styles["ms-pricing-card__features"]}
          data-ms-id="features"
        >
          <p
            className={styles["ms-pricing-card__feature-projects"]}
            data-ms-id="feature-projects"
          >
            {"✓  Unlimited projects"}
          </p>
          <p
            className={styles["ms-pricing-card__feature-exports"]}
            data-ms-id="feature-exports"
          >
            {"✓  Every export target"}
          </p>
          <p
            className={styles["ms-pricing-card__feature-motion"]}
            data-ms-id="feature-motion"
          >
            {"✓  Springs, stagger and triggers"}
          </p>
        </div>
        <div
          className={styles["ms-pricing-card__button"]}
          data-ms-id="button"
          role="button"
          tabIndex={0}
          aria-label="Choose plan"
        >
          <div
            className={styles["ms-pricing-card__button-surface"]}
            data-ms-id="button-surface"
            aria-hidden="true"
          />
          <p
            className={styles["ms-pricing-card__button-label"]}
            data-ms-id="button-label"
          >
            Choose plan
          </p>
          <div
            className={styles["ms-pricing-card__check"]}
            data-ms-id="check"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
