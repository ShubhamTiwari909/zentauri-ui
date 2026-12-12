"use client";

import { motion } from "framer-motion";

import { useMediaQuery } from "../../../hooks/useMediaQuery";
import {
  ReleaseBeaconBase,
  type ReleaseBeaconParts,
} from "../release-beacon-base";
import { releaseBeaconEntrance } from "./animations";
import type { ReleaseBeaconAnimatedProps } from "./types";

const parts: ReleaseBeaconParts = {
  Panel: (props) => (
    <motion.div
      {...props}
      initial="initial"
      animate="visible"
      variants={releaseBeaconEntrance.panel}
    />
  ),
  Medallion: (props) => (
    <motion.span {...props} variants={releaseBeaconEntrance.medallion} />
  ),
  Copy: (props) => (
    <motion.div {...props} variants={releaseBeaconEntrance.copy} />
  ),
  Check: (props) => (
    <motion.path {...props} variants={releaseBeaconEntrance.check} />
  ),
  Fill: (props) => (
    <motion.span {...props} variants={releaseBeaconEntrance.fill} />
  ),
};

export function ReleaseBeaconAnimated({
  animation = "reveal",
  ...props
}: ReleaseBeaconAnimatedProps) {
  const allowMotion = useMediaQuery("(prefers-reduced-motion: no-preference)");

  return (
    <ReleaseBeaconBase
      {...props}
      parts={animation === "reveal" && allowMotion ? parts : undefined}
    />
  );
}
