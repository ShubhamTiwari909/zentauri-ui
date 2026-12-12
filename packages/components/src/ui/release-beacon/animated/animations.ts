import type { Variants } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

export const releaseBeaconEntrance = {
  panel: {
    initial: { opacity: 0.88, y: 7 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.26, ease } },
  },
  medallion: {
    initial: { scale: 0.88 },
    visible: {
      scale: 1,
      transition: { type: "spring", delay: 0.08, stiffness: 330, damping: 22 },
    },
  },
  copy: {
    initial: { opacity: 0.7, y: 4 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { delay: 0.1, duration: 0.28, ease },
    },
  },
  check: {
    initial: { pathLength: 0 },
    visible: {
      pathLength: 1,
      transition: { delay: 0.18, duration: 0.32, ease },
    },
  },
  fill: {
    initial: { scaleX: 0 },
    visible: { scaleX: 1, transition: { delay: 0.34, duration: 0.48, ease } },
  },
} satisfies Record<string, Variants>;
