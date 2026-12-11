import { animate } from "motion";

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
export function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = animate(
    [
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
    ],
    { autoplay: false },
  );

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.complete();
  } else {
    timeline.play();
  }

  // Stop the animation and return every element to its starting state.
  return () => {
    timeline.cancel();
  };
}
