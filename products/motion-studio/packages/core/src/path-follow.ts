import { flattenPath, measure, pointAlong, type MeasuredPath } from "./path-geometry";
import { sampleTrack } from "./sample";
import type { MotionElement, Project, Track } from "./schema";

/**
 * Following a path (Phase 9). An `along` track plays a layer's progress along a path layer, from
 * 0 at its start to 1 at its end, with ordinary keys and eases. Engines know nothing of paths: for
 * playback the track becomes X and Y tracks (and Rotate, when the layer turns with the path),
 * sampled every ALONG_STEP_MS through the track's own eases and joined by straight steps. The
 * reference player, both live previews and every export play those same tracks.
 *
 * The path may move, turn, scale or change shape while the layer follows it (schema v7), in the
 * tracks that play alongside: the same timeline, or any load timeline when it is one. Each sample
 * then places the point on the path as the path is at that moment, about its centre as CSS
 * transforms it; the path's own rotation counts too.
 */
export const ALONG_STEP_MS = 25;

const round = (value: number) => Math.round(value * 100) / 100;

/** The path layer's first outline, mapped from its viewBox onto its frame as it's drawn. */
export function pathInFrame(path: Extract<MotionElement, { type: "path" }>): MeasuredPath {
  const [vx, vy, vw, vh] = path.viewBox;
  const { x, y, width, height } = path.frame;
  return measure(
    flattenPath(path.d).map((point) => ({
      x: x + ((point.x - vx) * width) / vw,
      y: y + ((point.y - vy) * height) / vh,
    })),
  );
}

/**
 * Evenly spaced sample times from the first key to the last of every track given, about
 * ALONG_STEP_MS apart, so an engine can play them as evenly spread keyframes (GSAP's array
 * keyframes). Times may fall between milliseconds, as stagger delays do.
 */
function sampleTimes(tracks: Track[]): number[] {
  const first = Math.min(...tracks.map((track) => track.keyframes[0]!.t));
  const span = Math.max(...tracks.map((track) => track.keyframes.at(-1)!.t)) - first;
  if (span === 0) return [first];
  const steps = Math.max(1, Math.ceil(span / ALONG_STEP_MS));
  return Array.from({ length: steps + 1 }, (_, i) => first + (span * i) / steps);
}

/** What moves a path: its tracks among those that play alongside the layer following it. */
const PATH_MOTION = new Set(["x", "y", "rotate", "scale", "shape"]);

/**
 * X, Y and Rotate tracks for one along track: offsets that put the layer's centre on the path.
 * `alongside` holds the tracks that play with it, so a path that moves is followed as it moves.
 */
export function bakeAlongTrack(project: Project, track: Track, alongside: Track[] = []): Track[] {
  const mover = project.elements.find((element) => element.id === track.target);
  const path = project.elements.find((element) => element.id === track.path?.target);
  if (!mover || path?.type !== "path") return [];
  const motion = new Map(
    alongside
      .filter(
        (other) => other.target === path.id && !other.stagger && PATH_MOTION.has(other.property),
      )
      .map((other) => [other.property, other]),
  );
  const at = (property: string, t: number) => {
    const moving = motion.get(property as Track["property"]);
    return moving ? sampleTrack(moving, t) : undefined;
  };
  const measured = pathInFrame(path);
  const outlines = new Map<string, MeasuredPath>();
  const outline = (t: number) => {
    const d = at("shape", t);
    if (typeof d !== "string") return measured;
    let shaped = outlines.get(d);
    if (!shaped) outlines.set(d, (shaped = pathInFrame({ ...path, d })));
    return shaped;
  };
  const pivot = {
    x: path.frame.x + path.frame.width / 2,
    y: path.frame.y + path.frame.height / 2,
  };
  /** A point on the path's outline, where the path's transforms put it at time t. */
  const place = (point: { x: number; y: number }, angle: number, t: number) => {
    const turn = (path.frame.rotation ?? 0) + Number(at("rotate", t) ?? 0);
    if (motion.size === 0 && turn === 0) return { point, angle };
    const scale = Number(at("scale", t) ?? 1);
    const radians = (turn * Math.PI) / 180;
    const dx = (point.x - pivot.x) * scale;
    const dy = (point.y - pivot.y) * scale;
    return {
      point: {
        x: pivot.x + Number(at("x", t) ?? 0) + dx * Math.cos(radians) - dy * Math.sin(radians),
        y: pivot.y + Number(at("y", t) ?? 0) + dx * Math.sin(radians) + dy * Math.cos(radians),
      },
      angle: angle + turn,
    };
  };
  const centre = {
    x: mover.frame.x + mover.frame.width / 2,
    y: mover.frame.y + mover.frame.height / 2,
  };
  const times = sampleTimes([track, ...motion.values()]);
  let previous: number | null = null;
  const samples = times.map((t) => {
    const along = pointAlong(outline(t), Number(sampleTrack(track, t)));
    const { point, angle } = place(along.point, along.angle, t);
    // Keep the angle continuous, so a turn past ±180° doesn't spin the long way round.
    let turn = angle;
    if (previous !== null) {
      while (turn - previous > 180) turn -= 360;
      while (turn - previous < -180) turn += 360;
    }
    previous = turn;
    return { t, x: round(point.x - centre.x), y: round(point.y - centre.y), turn: round(turn) };
  });
  const derived = (
    property: "x" | "y" | "rotate",
    pick: (s: (typeof samples)[number]) => number,
  ): Track => ({
    // Engines recognise a baked path by this suffix, and may play its samples as one tween.
    id: `${track.id}--along-${property}`,
    target: track.target,
    property,
    keyframes: samples.map((sample) => ({ t: sample.t, v: pick(sample) })),
  });
  return [
    derived("x", (s) => s.x),
    derived("y", (s) => s.y),
    ...(track.path?.orient ? [derived("rotate", (s) => s.turn)] : []),
  ];
}

/** The project with every along track replaced by the X, Y and Rotate tracks it plays as. */
export function bakeAlong(project: Project): Project {
  const has = project.timelines.some((timeline) =>
    timeline.tracks.some((track) => track.property === "along"),
  );
  if (!has) return project;
  return {
    ...project,
    timelines: project.timelines.map((timeline) => {
      // Load timelines all play from the page's load, so a path may move in any of them.
      const alongside =
        timeline.trigger.type === "load"
          ? project.timelines
              .filter((other) => other.trigger.type === "load")
              .flatMap((other) => other.tracks)
          : timeline.tracks;
      return {
        ...timeline,
        tracks: timeline.tracks.flatMap((track) =>
          track.property === "along" ? bakeAlongTrack(project, track, alongside) : [track],
        ),
      };
    }),
  };
}
