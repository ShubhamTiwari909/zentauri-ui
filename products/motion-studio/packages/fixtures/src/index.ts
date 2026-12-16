export { default as heroBrief } from "./composition/hero.json" with { type: "json" };
import type { ProjectInput } from "@motion-studio/core";
import { eventTicket } from "./projects/event-ticket";
import { heroEntrance } from "./projects/hero-entrance";
import { loadingDots } from "./projects/loading-dots";
import { pricingCard } from "./projects/pricing-card";
import { productCard } from "./projects/product-card";
import { scrollStory } from "./projects/scroll-story";
import { shapeShift } from "./projects/shape-shift";
import { tourEasing } from "./tour/easing";
import { tourPaths } from "./tour/paths";
import { tourProperties } from "./tour/properties";
import { tourStagger } from "./tour/stagger";
import { tourStyles } from "./tour/styles";
import { tourTriggers } from "./tour/triggers";

export {
  eventTicket,
  heroEntrance,
  loadingDots,
  pricingCard,
  productCard,
  scrollStory,
  shapeShift,
  tourEasing,
  tourPaths,
  tourProperties,
  tourStagger,
  tourStyles,
  tourTriggers,
};

/** Every sample project, keyed by id. Tests validate all of them against the current schema. */
export const SAMPLE_PROJECTS = {
  "hero-entrance": heroEntrance,
  "product-card": productCard,
  "loading-dots": loadingDots,
  "event-ticket": eventTicket,
  "pricing-card": pricingCard,
  "scroll-story": scrollStory,
  "shape-shift": shapeShift,
} as const satisfies Record<string, ProjectInput>;

/**
 * The feature tour: short samples that each show one part of Motion Studio, every layer labelled
 * with the setting it demonstrates. They open from the Samples menu like the samples above, but
 * are tested more lightly (schemas, preview parity, every export target exports them cleanly,
 * and a build-free page per engine in the browser), not snapshot across every target.
 */
export const TOUR_PROJECTS = {
  "tour-properties": tourProperties,
  "tour-easing": tourEasing,
  "tour-stagger": tourStagger,
  "tour-triggers": tourTriggers,
  "tour-paths": tourPaths,
  "tour-styles": tourStyles,
} as const satisfies Record<string, ProjectInput>;
export * from "./effects";
export * from "./catalog";
export * from "./recipe-packs";
