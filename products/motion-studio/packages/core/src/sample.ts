import { clampEffect, isEffect } from "./effects";
import { sequenceDuration, playbackPosition } from "./timing/clock";
import { resolveEase } from "./easing";
import { lerp, mixColor, mixPath } from "./interpolate";
import { PROPERTIES, type AnimatableProperty } from "./properties";
import type { Project, Stagger, Timeline, Track } from "./schema";
import { staggerChildren } from "./split";

export type PropertyValue = number | string;
/** The animated values of one element at one moment. Properties with no track are absent. */
export type ElementValues = Partial<Record<AnimatableProperty, PropertyValue>>;
/** Element id → its animated values. Elements with no tracks are absent. */
export type FrameValues = Map<string, ElementValues>;

/**
 * A track's value at time t (ms). Before the first key it holds the first value; after the last
 * key it holds the last. Between two keys, the ease on the earlier key shapes the segment.
 */
export function sampleTrack(track: Track, t: number): PropertyValue {
  const keys = track.keyframes;
  const first = keys[0]!;
  if (t <= first.t) return first.v;
  const last = keys.at(-1)!;
  if (t >= last.t) return last.v;

  // Find the segment [keys[i], keys[i + 1]] containing t. Tracks are short; a linear scan is fine.
  let i = 0;
  while (keys[i + 1]!.t <= t) i++;
  const from = keys[i]!;
  const to = keys[i + 1]!;
  const span = to.t - from.t;
  const easing = resolveEase(from.ease, span);
  if (typeof easing !== "function") throw new TypeError("Invalid easing function");
  const progress = easing((t - from.t) / span);

  if (typeof from.v === "number" && typeof to.v === "number") {
    const v = lerp(from.v, to.v, progress);
    return isEffect(track.property) ? clampEffect(track.property, v) : v;
  }
  if (typeof from.v === "string" && typeof to.v === "string")
    return PROPERTIES[track.property].kind === "path"
      ? mixPath(from.v, to.v, progress)
      : mixColor(from.v, to.v, progress);
  // The schema forbids mixed kinds within a track; hold the earlier value rather than guess.
  return from.v;
}

/**
 * Each child's delay in ms for a staggered track over `count` children: `each` × the child's
 * distance from the origin (the first, last or middle child). Motion's stagger uses the same rule.
 */
export function staggerDelays(stagger: Stagger, count: number): number[] {
  const origin =
    stagger.from === "first" ? 0 : stagger.from === "last" ? count - 1 : (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => stagger.each * Math.abs(i - origin));
}

const expanded = new WeakMap<Project, Project>();

/**
 * Which properties play on each element, across every timeline, with a staggered track counted
 * on the layers it moves. Static styles that a track takes over (filters) read this.
 */
export function animatedByElement(project: Project): Map<string, Set<AnimatableProperty>> {
  const animated = new Map<string, Set<AnimatableProperty>>();
  for (const timeline of expandStagger(project).timelines) {
    for (const track of timeline.tracks) {
      const properties = animated.get(track.target) ?? new Set<AnimatableProperty>();
      properties.add(track.property);
      animated.set(track.target, properties);
    }
  }
  return animated;
}

/**
 * The project with every staggered track replaced by one track per child of its group, each with
 * its keys delayed by that child's stagger delay. Delays can fall between milliseconds.
 */
export function expandStagger(project: Project): Project {
  const cached = expanded.get(project);
  if (cached) return cached;
  const hasStagger = project.timelines.some((timeline) =>
    timeline.tracks.some((track) => track.stagger),
  );
  const result: Project = hasStagger
    ? {
        ...project,
        timelines: project.timelines.map((timeline) => ({
          ...timeline,
          tracks: timeline.tracks.flatMap((track): Track[] => {
            if (!track.stagger) return [track];
            const children = staggerChildren(project, track.target);
            const delays = staggerDelays(track.stagger, children.length);
            return children.map((child, i) => {
              const { stagger: _stagger, ...rest } = track;
              return {
                ...rest,
                id: `${track.id}--${child}`,
                target: child,
                keyframes: track.keyframes.map((key) => ({ ...key, t: key.t + delays[i]! })),
              };
            });
          }),
        })),
      }
    : project;
  expanded.set(project, result);
  return result;
}

export const isInteractive = (timeline: Timeline) => timeline.trigger.type !== "load";

/**
 * The last key across a timeline's tracks, in ms, stagger delays included when the project is
 * given. An empty timeline lasts 0 ms.
 */
export function passDuration(timeline: Timeline, project?: Project): number {
  const resolved = project
    ? (expandStagger(project).timelines.find((t) => t.id === timeline.id) ?? timeline)
    : timeline;
  return resolved.tracks.reduce((max, track) => Math.max(max, track.keyframes.at(-1)?.t ?? 0), 0);
}

export function timelineDuration(timeline: Timeline, project?: Project) {
  // Filtering hidden layers for Try can leave just a static key.
  const d = passDuration(timeline, project);
  return d === 0 ? 0 : sequenceDuration(d, timeline.playback);
}
/** Load timelines start together on load, so the page's animation lasts as long as the longest. */
export function projectDuration(project: Project): number {
  return project.timelines
    .filter((timeline) => !isInteractive(timeline))
    .reduce(
      (max, timeline) => Math.max(max, timelineDuration(timeline, project)),
      project.depth?.durationMs ?? 0,
    );
}

/** How long playback runs: the load timelines, or one interaction timeline when it is active. */
export function playbackDuration(project: Project, active?: string): number {
  const timeline = project.timelines.find((t) => t.id === active);
  return timeline && isInteractive(timeline)
    ? timelineDuration(timeline, project)
    : projectDuration(project);
}

export type SampleOptions = {
  /**
   * The timeline being played or edited. When it is an interaction (hover or click), it plays at
   * t and load timelines show their finished state; otherwise load timelines play at t. Other
   * interaction timelines rest at their start.
   */
  active?: string | undefined;
  /**
   * Each timeline's own time in ms, by id, as on a live page where every trigger keeps its own
   * clock (the editor's Try mode). Overrides `active`; a timeline not listed rests at its start.
   */
  times?: Readonly<Record<string, number>> | undefined;
};

/** Every animated element's values at time t (ms). */
export function sampleProject(
  project: Project,
  t: number,
  options: SampleOptions = {},
): FrameValues {
  const resolved = expandStagger(project);
  const active = resolved.timelines.find((timeline) => timeline.id === options.active);
  const loadPlays = !active || !isInteractive(active);
  const frame: FrameValues = new Map();
  for (const timeline of resolved.timelines) {
    const elapsed = options.times
      ? (options.times[timeline.id] ?? 0)
      : isInteractive(timeline)
        ? timeline.id === active?.id
          ? t
          : 0
        : loadPlays
          ? t
          : timelineDuration(timeline);
    const d = timeline.playback ? passDuration(timeline) : 0;
    const at =
      timeline.playback && d > 0
        ? playbackPosition(elapsed, d, timeline.playback).localMs
        : elapsed;
    for (const track of timeline.tracks) {
      const values = frame.get(track.target) ?? {};
      values[track.property] = sampleTrack(track, at);
      frame.set(track.target, values);
    }
  }
  return frame;
}

/** Where an element sits in the window: its top (px from the window's top) and its height. */
export type ViewportRect = { top: number; height: number };

/**
 * A scroll timeline's progress, 0 to 1, for where its target sits in a window `viewport` px tall.
 * Scrolling moves every point the same distance, so progress is linear in scroll between the
 * start and end points (ADR 0009). Exports reproduce this with GSAP ScrollTrigger and Motion.
 */
export function scrollProgress(
  points: { start: readonly [number, number]; end: readonly [number, number] },
  rect: ViewportRect,
  viewport: number,
): number {
  // How far the page has to scroll for each point to reach its line (negative once past it).
  const toStart = rect.top + points.start[0] * rect.height - points.start[1] * viewport;
  const toEnd = rect.top + points.end[0] * rect.height - points.end[1] * viewport;
  if (toStart === toEnd) return toStart > 0 ? 0 : 1;
  return Math.min(1, Math.max(0, toStart / (toStart - toEnd)));
}

/** Is any part of the target inside the window, less `inset` of its height at top and bottom? */
export function isInView(inset: number, rect: ViewportRect, viewport: number): boolean {
  return rect.top < viewport * (1 - inset) && rect.top + rect.height > viewport * inset;
}

/**
 * A pinned timeline's progress, 0 to 1: from when its section's top reaches the window's top to
 * when its bottom reaches the window's bottom. `rect` is the section (the stage's pin wrapper).
 */
export function pinProgress(rect: ViewportRect, viewport: number): number {
  const distance = rect.height - viewport;
  if (distance <= 0) return rect.top <= 0 ? 1 : 0;
  return Math.min(1, Math.max(0, -rect.top / distance));
}
