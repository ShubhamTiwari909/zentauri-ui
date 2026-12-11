import {
  animatedByElement,
  camelCss,
  filterCss,
  staticCss,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import type { CSSProperties } from "react";

/** Each project's animated properties per element, worked out once per version of the project. */
const cache = new WeakMap<Project, Map<string, Set<string>>>();

function animatedIn(project: Project) {
  let animated = cache.get(project);
  if (!animated) {
    animated = animatedByElement(project);
    cache.set(project, animated);
  }
  return animated;
}

/**
 * A layer's static look as React styles: core's staticCss, which every export uses too. An
 * animated filter reads its CSS variable, which the playing engine (or the sampled values) sets.
 */
export const staticStyle = (element: MotionElement, project: Project): CSSProperties =>
  Object.fromEntries(
    staticCss(element, animatedIn(project).get(element.id)).map(([property, value]) => [
      camelCss(property),
      value,
    ]),
  );

/** A split text's piece: an inline box, with any filter its tracks play read from variables. */
export const pieceStyle = (project: Project, id: string): CSSProperties => {
  const filter = filterCss(undefined, animatedIn(project).get(id));
  return { display: "inline-block", ...(filter && { filter }) };
};
