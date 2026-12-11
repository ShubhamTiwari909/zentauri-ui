import type { MotionElement, Project } from "@motion-studio/core";
import { useState } from "react";
import { documentStore } from "../state/document-store";
import {
  parallaxAxis,
  parallaxBlocked,
  parallaxDepth,
  setParallax,
  type ParallaxAxis,
} from "../state/parallax";
import { useSaveStatus } from "../state/persistence";
import { NumberField, SegmentedField } from "./fields";
import { Section } from "./Section";

const DRIFTS: { id: ParallaxAxis; label: string }[] = [
  { id: "y", label: "Up and down" },
  { id: "x", label: "Sideways" },
];

const HELP: Record<ParallaxAxis, string> = {
  y: "Above 0 sits further back and drifts down as the page scrolls; below 0 comes forward and moves faster.",
  x: "Above 0 drifts right as the page scrolls; below 0 drifts left.",
};

/**
 * A layer's parallax depth: how much it drifts against the page as the page scrolls, up and down
 * or sideways. It writes the shared Parallax scroll timeline (state/parallax), which plays in Try
 * mode and every export.
 */
export function ParallaxFields({ project, element }: { project: Project; element: MotionElement }) {
  const depth = parallaxDepth(project, element.id);
  // With no depth yet, start on the axis the layer can take: sideways when its Y animates.
  const [chosen, setChosen] = useState<ParallaxAxis | null>(null);
  const axis: ParallaxAxis =
    parallaxAxis(project, element.id) ??
    chosen ??
    (parallaxBlocked(project, element.id, "y") && !parallaxBlocked(project, element.id, "x")
      ? "x"
      : "y");
  const blocked = parallaxBlocked(project, element.id, axis);
  const blockedBoth = parallaxBlocked(project, element.id, axis === "y" ? "x" : "y") && blocked;

  const apply = (value: number, towards: ParallaxAxis, key?: string) => {
    const result = setParallax(project, element.id, value, towards);
    if ("error" in result) {
      useSaveStatus.setState({ message: result.error });
      return false;
    }
    documentStore.getState().change("Set parallax depth", result.recipe, {
      ...(key && { coalesceKey: `${element.id}:${key}` }),
    });
    return true;
  };

  return (
    <Section title="Parallax">
      <div className="grid gap-2">
        {blockedBoth && depth === 0 ? (
          <p className="text-label text-ink-soft">{blocked}</p>
        ) : (
          <>
            <SegmentedField
              label="Drift"
              value={axis}
              options={DRIFTS}
              onChange={(next) => {
                setChosen(next);
                // A layer with a depth moves it to the other axis, keeping the depth.
                if (depth !== 0) apply(depth, next);
              }}
            />
            {blocked && depth === 0 ? (
              <p className="text-label text-ink-soft">{blocked}</p>
            ) : (
              <>
                <NumberField
                  label="Depth"
                  value={depth}
                  min={-100}
                  max={100}
                  suffix="%"
                  onCommit={(value, key) => apply(value, axis, key)}
                />
                <p className="text-label text-ink-soft">
                  {HELP[axis]} At the middle of the scroll every layer is where you placed it. Try
                  it in Try mode.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </Section>
  );
}
