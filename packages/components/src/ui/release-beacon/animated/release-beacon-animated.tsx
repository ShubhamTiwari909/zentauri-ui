"use client";

import { motion, useReducedMotion } from "framer-motion";

import { cn } from "../../../lib/utils";
import {
  ReleaseBeaconBase,
  type ReleaseBeaconParts,
} from "../release-beacon-base";
import { releaseBeaconEntrance } from "./animations";
import type { ReleaseBeaconAnimatedProps } from "./types";

// Keep the initial markup stable for hydration. The media classes paint the
// completed state for reduced motion before JavaScript runs.
const reducedPosition = "motion-reduce:transform-none!";
const reducedReveal = `motion-reduce:opacity-100! ${reducedPosition}`;

const Panel: ReleaseBeaconParts["Panel"] = ({ className, ...props }) => {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      {...props}
      className={cn(className, reducedReveal)}
      initial="initial"
      animate={reduceMotion ? "reduced" : "visible"}
      variants={releaseBeaconEntrance.panel}
    />
  );
};

const parts: ReleaseBeaconParts = {
  Panel,
  Medallion: ({ className, ...props }) => (
    <motion.span
      {...props}
      className={cn(className, reducedPosition)}
      variants={releaseBeaconEntrance.medallion}
    />
  ),
  Copy: ({ className, ...props }) => (
    <motion.div
      {...props}
      className={cn(className, reducedReveal)}
      variants={releaseBeaconEntrance.copy}
    />
  ),
  Check: (props) => (
    <motion.path
      {...props}
      className="motion-reduce:[stroke-dasharray:none]!"
      variants={releaseBeaconEntrance.check}
    />
  ),
  Fill: ({ className, ...props }) => (
    <motion.span
      {...props}
      className={cn(className, reducedPosition)}
      variants={releaseBeaconEntrance.fill}
    />
  ),
};

export function ReleaseBeaconAnimated({
  animation = "reveal",
  ...props
}: ReleaseBeaconAnimatedProps) {
  return (
    <ReleaseBeaconBase
      {...props}
      parts={animation === "reveal" ? parts : undefined}
    />
  );
}
