import { springEasing, type AnimationPlayer, type Project } from "@motion-studio/core";
import { animate, stagger, type AnimationSequence } from "motion";
import {
  planMotionSequence,
  srgbMixer,
  type MotionEase,
  type MotionPlan,
  type MotionTimelinePlan,
} from "./plan";

export type MotionPlayerOptions = {
  project: Project;
  /** The DOM node for an element id. Elements it can't find are skipped. */
  resolveTarget: (elementId: string) => Element | null;
  /**
   * The timeline to play: an interaction's id plays that interaction with the page's load
   * animation finished; anything else plays the load timelines.
   */
  timelineId?: string | undefined;
  loop?: boolean;
  speed?: number;
};

const toMotionEase = (ease: MotionEase) =>
  ease === "linear"
    ? "linear"
    : "spring" in ease
      ? springEasing(ease.spring, ease.duration)
      : ([...ease] as [number, number, number, number]);

/** One planned timeline as a Motion sequence: one segment per track, all starting at 0. */
export function buildMotionSequence(
  timeline: MotionTimelinePlan,
  resolveTarget: (elementId: string) => Element | null,
): AnimationSequence {
  const sequence: AnimationSequence = [];
  for (const track of timeline.tracks) {
    // A shape is the d attribute of the path inside the layer.
    const targets = (track.stagger?.children ?? [track.target])
      .map((id) => {
        const node = resolveTarget(id);
        return track.property === "d" ? (node?.querySelector("path") ?? null) : node;
      })
      .filter((target): target is Element => target !== null);
    if (targets.length === 0) continue;
    sequence.push([
      track.stagger ? targets : targets[0]!,
      { [track.property]: track.values },
      {
        at: 0,
        duration: track.duration,
        times: track.times,
        ease: track.ease.map(toMotionEase),
        ...(track.color && { mixer: srgbMixer }),
        ...(track.stagger && { delay: stagger(track.stagger.each, { from: track.stagger.from }) }),
      },
    ]);
  }
  for (const label of timeline.labels) sequence.push({ name: label.name, at: label.at });
  return sequence;
}

/** The timeline a player drives: the chosen interaction, or the load timelines. */
export const activeMotionTimeline = (plan: MotionPlan, timelineId: string | undefined) =>
  plan.interactions.find((interaction) => interaction.id === timelineId) ?? plan.load;

/**
 * The Motion adapter's player: the shared plan run as a Motion timeline on real DOM nodes,
 * behind the same AnimationPlayer contract as the reference player.
 */
export function createMotionPlayer(options: MotionPlayerOptions): AnimationPlayer {
  const plan = planMotionSequence(options.project);
  const active = activeMotionTimeline(plan, options.timelineId);
  const durationMs = active.duration * 1000;
  const listeners = new Set<(player: AnimationPlayer) => void>();
  let loop = options.loop ?? false;
  let playing = false;
  let destroyed = false;
  let speed = options.speed ?? 1;
  const notify = () => listeners.forEach((listener) => listener(player));

  // Motion's cancel() resets values rather than removing them, so remember each node's own inline
  // style and put it back on destroy().
  const originals = new Map<Element, string | null>();
  const resolveTarget = (id: string) => {
    const target = options.resolveTarget(id);
    if (target && !originals.has(target)) originals.set(target, target.getAttribute("style"));
    return target;
  };

  // Editing an interaction happens after the page has loaded: show the load animation finished.
  const rest: { stop(): void }[] = [];
  if (active !== plan.load) {
    const load = animate(buildMotionSequence(plan.load, resolveTarget), { autoplay: false });
    load.time = plan.load.duration;
    rest.push(load);
  }
  for (const interaction of plan.interactions) {
    if (interaction === active) continue;
    const idle = animate(buildMotionSequence(interaction, resolveTarget), { autoplay: false });
    idle.time = 0;
    rest.push(idle);
  }
  const timeline = animate(buildMotionSequence(active, resolveTarget), {
    autoplay: false,
    onUpdate: notify,
    onComplete: () => {
      if (loop && !destroyed) {
        timeline.time = 0;
        timeline.play();
        notify();
        return;
      }
      playing = false;
      notify();
    },
  });
  timeline.speed = speed;
  // Render the starting values now rather than on the first play.
  timeline.time = 0;

  const atEnd = () => timeline.time * 1000 >= durationMs - 0.5;

  const player: AnimationPlayer = {
    get time() {
      return Math.min(durationMs, Math.max(0, timeline.time * 1000));
    },
    get duration() {
      return durationMs;
    },
    get playing() {
      return playing;
    },
    get speed() {
      return speed;
    },
    get loop() {
      return loop;
    },
    play() {
      if (destroyed || durationMs === 0) return;
      if (atEnd()) timeline.time = 0;
      timeline.play();
      playing = true;
      notify();
    },
    pause() {
      if (!playing) return;
      timeline.pause();
      playing = false;
      notify();
    },
    resume() {
      if (destroyed || playing || atEnd()) return;
      timeline.play();
      playing = true;
      notify();
    },
    restart() {
      if (destroyed || durationMs === 0) return;
      timeline.time = 0;
      timeline.play();
      playing = true;
      notify();
    },
    seek(ms) {
      timeline.time = Math.min(durationMs, Math.max(0, ms)) / 1000;
      notify();
    },
    setSpeed(next) {
      if (!Number.isFinite(next) || next <= 0) {
        throw new RangeError("Playback speed must be greater than 0.");
      }
      speed = next;
      timeline.speed = next;
      notify();
    },
    setLoop(next) {
      loop = next;
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy() {
      destroyed = true;
      playing = false;
      listeners.clear();
      timeline.stop();
      rest.forEach((other) => other.stop());
      // Hand the DOM back to its owner exactly as it was before Motion touched it.
      for (const [target, style] of originals) {
        if (style === null) target.removeAttribute("style");
        else target.setAttribute("style", style);
      }
    },
  };
  return player;
}
