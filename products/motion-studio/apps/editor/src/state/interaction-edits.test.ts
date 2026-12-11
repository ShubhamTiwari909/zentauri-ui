import {
  loadProject,
  ProjectSchema,
  springSettleTime,
  type Project,
  type SpringEase,
} from "@motion-studio/core";
import { pricingCard } from "@motion-studio/fixtures";
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { activeTimeline, animatedProperties, timelineLabel } from "../lib/project";
import {
  addInteraction,
  addMarker,
  addTrack,
  deleteElements,
  deleteTimeline,
  fitSpringSegment,
  pasteKeys,
  setTrackStagger,
  setTrigger,
} from "./edits";
import { ungroup } from "./layout-edits";

function sample(): Project {
  const result = loadProject(pricingCard);
  if (!result.ok) throw result.error;
  return result.project;
}

/** Every edit must leave a project the schema accepts. */
function valid(project: Project) {
  const parsed = ProjectSchema.safeParse(project);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues, null, 2));
  return project;
}

describe("timelines in the editor", () => {
  it("edit the load timeline unless another is chosen", () => {
    const project = sample();
    expect(activeTimeline(project, null)?.id).toBe("intro");
    expect(activeTimeline(project, "lift")?.id).toBe("lift");
    expect(activeTimeline(project, "gone")?.id).toBe("intro");
    expect(timelineLabel(project, project.timelines[1]!)).toBe("Hover · Plan card");
    expect(timelineLabel(project, project.timelines[2]!)).toBe("Click · Choose plan");
  });

  it("add a hover or click timeline on a layer", () => {
    const project = sample();
    const result = addInteraction(project, "click", "title")!;
    const next = valid(produce(project, result.recipe));
    const added = next.timelines.find((timeline) => timeline.id === result.id)!;
    expect(added.trigger).toEqual({ type: "click", target: "title", action: "toggle" });
    expect(added.name).toBe("Click Title");
  });

  it("put new tracks and markers in the active timeline", () => {
    const project = sample();
    const track = addTrack(project, "title", "y", 0, "lift")!;
    let next = valid(produce(project, track.recipe));
    expect(next.timelines.find((t) => t.id === "lift")!.tracks.at(-1)!.target).toBe("title");
    const marker = addMarker(next, 200, "choose");
    next = valid(produce(next, marker.recipe));
    expect(next.timelines.find((t) => t.id === "choose")!.markers).toHaveLength(1);
  });

  it("refuse a property another timeline already animates", () => {
    const project = sample();
    // plan's y plays on load; the hover timeline can't take it too.
    expect(addTrack(project, "plan", "y", 0, "lift")).toBeNull();
    // The features' x is staggered from their group, so a feature can't animate x itself.
    expect(animatedProperties(project, "feature-exports").has("x")).toBe(true);
    expect(addTrack(project, "feature-exports", "x", 0, "intro")).toBeNull();
  });

  it("paste only onto properties free in the active timeline", () => {
    const project = sample();
    const result = pasteKeys(
      project,
      "plan",
      [
        { property: "y", keys: [{ offset: 0, v: 10 }] },
        { property: "rotate", keys: [{ offset: 0, v: 5 }] },
      ],
      0,
      "lift",
    )!;
    const next = valid(produce(project, result.recipe));
    const lift = next.timelines.find((t) => t.id === "lift")!;
    expect(lift.tracks.map((t) => t.property)).toEqual(["scale", "opacity", "rotate"]);
  });

  it("change a trigger and delete an interaction, but never the load timeline", () => {
    const project = sample();
    let next = valid(
      produce(project, setTrigger("choose", { type: "click", target: "plan", action: "restart" })),
    );
    expect(next.timelines[2]!.trigger).toEqual({
      type: "click",
      target: "plan",
      action: "restart",
    });
    next = valid(produce(next, deleteTimeline("intro")));
    expect(next.timelines).toHaveLength(3);
    next = valid(produce(next, deleteTimeline("lift")));
    expect(next.timelines.map((t) => t.id)).toEqual(["intro", "choose"]);
  });

  it("drop a hover or click timeline when its layer goes", () => {
    const project = sample();
    const next = valid(produce(project, deleteElements(["button"])));
    expect(next.timelines.map((t) => t.id)).toEqual(["intro", "lift"]);
    // The check scale track went with its layer.
    expect(next.timelines.flatMap((t) => t.tracks).some((t) => t.target === "check")).toBe(false);
  });

  it("drop the trigger and stagger tracks when their group is ungrouped", () => {
    const project = sample();
    let next = valid(produce(project, ungroup("button")));
    expect(next.timelines.map((t) => t.id)).toEqual(["intro", "lift"]);
    next = valid(produce(next, ungroup("features")));
    expect(next.timelines[0]!.tracks.some((track) => track.stagger)).toBe(false);
  });
});

describe("stagger", () => {
  it("staggers a group's track over its layers, and stops", () => {
    const project = sample();
    const off = setTrackStagger(project, "features-opacity", undefined)!;
    let next = valid(produce(project, off));
    expect(next.timelines[0]!.tracks.find((t) => t.id === "features-opacity")!.stagger).toBe(
      undefined,
    );
    next = valid(
      produce(next, setTrackStagger(next, "features-opacity", { each: 40, from: "center" })!),
    );
    expect(next.timelines[0]!.tracks.find((t) => t.id === "features-opacity")!.stagger).toEqual({
      each: 40,
      from: "center",
    });
  });

  it("is refused when a layer in the group animates the property itself", () => {
    const project = produce(sample(), (draft) => {
      draft.timelines[0]!.tracks.push({
        id: "button-surface-x",
        target: "button-surface",
        property: "x",
        keyframes: [{ t: 0, v: 0 }],
      });
      draft.timelines[2]!.tracks.push({
        id: "button-x",
        target: "button",
        property: "x",
        keyframes: [{ t: 0, v: 0 }],
      });
    });
    expect(setTrackStagger(project, "button-x", { each: 50, from: "first" })).toBeNull();
    // Not a group: no stagger.
    expect(setTrackStagger(project, "button-surface-x", { each: 50, from: "first" })).toBeNull();
  });
});

describe("springs", () => {
  it("fit a segment to the spring's settle time", () => {
    const project = sample();
    const spring = project.timelines[0]!.tracks[0]!.keyframes[0]!.ease as SpringEase;
    const fit = fitSpringSegment(project, "plan-y", 0)!;
    expect(fit.landed).toBe(springSettleTime(spring));
    const next = valid(produce(project, fit.recipe));
    expect(next.timelines[0]!.tracks[0]!.keyframes[1]!.t).toBe(fit.landed);
  });

  it("only fit a segment that starts with a spring", () => {
    expect(fitSpringSegment(sample(), "plan-opacity", 0)).toBeNull();
  });
});
