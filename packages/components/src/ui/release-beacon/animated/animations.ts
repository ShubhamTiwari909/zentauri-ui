import type { Variants } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;
const immediate = { duration: 0 };

export const releaseBeaconEntrance = {
  panel: {
    initial: { opacity: 0.88, y: 7 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.26, ease } },
    reduced: { opacity: 1, y: 0, transition: immediate },
  },
  medallion: {
    initial: { scale: 0.88 },
    visible: {
      scale: 1,
      transition: { type: "spring", delay: 0.08, stiffness: 330, damping: 22 },
    },
    reduced: { scale: 1, transition: immediate },
  },
  copy: {
    initial: { opacity: 0.7, y: 4 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { delay: 0.1, duration: 0.28, ease },
    },
    reduced: { opacity: 1, y: 0, transition: immediate },
  },
  check: {
    initial: { pathLength: 0 },
    visible: {
      pathLength: 1,
      transition: { delay: 0.18, duration: 0.32, ease },
    },
    reduced: { pathLength: 1, transition: immediate },
  },
  fill: {
    initial: { scaleX: 0 },
    visible: { scaleX: 1, transition: { delay: 0.34, duration: 0.48, ease } },
    reduced: { scaleX: 1, transition: immediate },
  },
} satisfies Record<string, Variants>;
