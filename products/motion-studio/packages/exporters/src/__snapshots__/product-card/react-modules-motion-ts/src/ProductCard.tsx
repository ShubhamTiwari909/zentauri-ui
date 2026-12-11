import { useAnimate } from "motion/react";
import { useEffect } from "react";
import styles from "./ProductCard.module.css";

export default function ProductCard() {
  const [scope, animate] = useAnimate();

  useEffect(() => {
    const el = (id: string) => `[data-ms-id="${id}"]`;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // useAnimate scopes selectors to this component.
    const timeline = animate([
      [
        el("card"),
        { y: [80, 0] },
        { at: 0, duration: 0.7, ease: [0.16, 1, 0.3, 1] },
      ],
      [
        el("card"),
        { opacity: [0, 1] },
        { at: 0, duration: 0.4, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("card"),
        { rotate: [-4, 0] },
        { at: 0, duration: 0.9, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("photo"),
        { y: [80, 0] },
        { at: 0, duration: 0.7, ease: [0.16, 1, 0.3, 1] },
      ],
      [
        el("photo"),
        { rotate: [-4, 0] },
        { at: 0, duration: 0.9, ease: [0, 0, 0.58, 1] },
      ],
      [
        el("photo"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.7,
          times: [0, 0.285714, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("photo"),
        { "--ms-grayscale": [1, 1, 0] },
        {
          at: 0,
          duration: 1,
          times: [0, 0.2, 1],
          ease: ["linear", [0.42, 0, 0.58, 1]],
        },
      ],
      [
        el("title"),
        { x: [-24, -24, 0] },
        {
          at: 0,
          duration: 0.8,
          times: [0, 0.375, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("title"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 0.7,
          times: [0, 0.428571, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
      [
        el("badge"),
        { scale: [0, 0, 1.15, 1] },
        {
          at: 0,
          duration: 1.1,
          times: [0, 0.545455, 0.818182, 1],
          ease: ["linear", [0, 0, 0.58, 1], [0.42, 0, 0.58, 1]],
        },
      ],
      [
        el("price"),
        { opacity: [0, 0, 1] },
        {
          at: 0,
          duration: 1,
          times: [0, 0.75, 1],
          ease: ["linear", [0, 0, 0.58, 1]],
        },
      ],
    ]);

    // Respect reduced motion: show the finished state without animating.
    if (reduced) timeline.complete();
    return () => timeline.stop();
  }, [animate]);

  return (
    <section
      ref={scope}
      className={styles["ms-product-card"]}
      data-ms-stage="product-card"
      aria-label="Product card"
    >
      <div
        className={styles["ms-product-card__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-product-card__card"]}
        data-ms-id="card"
        aria-hidden="true"
      />
      <img
        className={styles["ms-product-card__photo"]}
        data-ms-id="photo"
        src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20400%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22sky%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23c9d6ff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23eef1f6%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22600%22%20height%3D%22400%22%20fill%3D%22url(%23sky)%22%2F%3E%3Cellipse%20cx%3D%22300%22%20cy%3D%22318%22%20rx%3D%22190%22%20ry%3D%2218%22%20fill%3D%22%2310131a%22%20opacity%3D%22.12%22%2F%3E%3Cpath%20d%3D%22M120%20290C130%20240%20170%20200%20230%20190L300%20150C330%20135%20360%20150%20370%20175L380%20205C430%20215%20470%20235%20480%20270L482%20300H120Z%22%20fill%3D%22%232c5cff%22%2F%3E%3Cpath%20d%3D%22M118%20296H484L478%20312C380%20318%20220%20318%20124%20312Z%22%20fill%3D%22%2310131a%22%2F%3E%3Cpath%20d%3D%22M300%20150L318%20196M330%20144L344%20190%22%20stroke%3D%22%23fff%22%20stroke-width%3D%228%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E"
        alt="A blue trail running shoe on a pale blue background"
      />
      <p className={styles["ms-product-card__title"]} data-ms-id="title">
        Trail Runner 3
      </p>
      <p
        className={styles["ms-product-card__was-price"]}
        data-ms-id="was-price"
      >
        $159
      </p>
      <div
        className={styles["ms-product-card__badge"]}
        data-ms-id="badge"
        aria-hidden="true"
      />
      <p className={styles["ms-product-card__price"]} data-ms-id="price">
        $129
      </p>
    </section>
  );
}
