import { springEasing, type AnimationPlayer, type Project } from "@motion-studio/core";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import {
  GSAP_EASE_PRECISION,
  planGsapTimeline,
  type GsapPlan,
  type GsapTimelinePlan,
} from "./plan";

// Through `typeof gsap`, so the published declarations import GSAP's types rather than lean on
// its global `gsap` namespace, which a project only has if it imports GSAP itself.
type TimelineVars = NonNullable<Parameters<typeof gsap.timeline>[0]>;
type Timeline = ReturnType<typeof gsap.timeline>;

export type GsapPlayerOptions = {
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

/**
 * The plan's eases as GSAP eases. CustomEase registers eases globally by name, so curves are keyed
 * by path; a spring is a function ease from core's closed-form spring.
 */
function createEases(plan: GsapPlan) {
  // Registered here rather than on import, so importing the package has no side effects.
  // Registering twice is harmless.
  gsap.registerPlugin(CustomEase);
  const eases = new Map<string, string | gsap.EaseFunction>([["none", "none"]]);
  for (const ease of plan.eases) {
    eases.set(
      ease.name,
      ease.kind === "bezier"
        ? CustomEase.create(`ms:${ease.path}`, ease.path, { precision: GSAP_EASE_PRECISION })
        : springEasing(ease.spring, ease.duration),
    );
  }
  return eases;
}

/** Apply each element's starting values. Outside any timeline: see buildGsapTimeline. */
export function applyGsapSets(
  plan: GsapPlan,
  resolveTarget: (elementId: string) => Element | null,
) {
  for (const set of plan.sets) {
    const target = resolveTarget(set.target);
    if (!target) continue;
    const { d, ...vars } = set.vars;
    if (Object.keys(vars).length > 0) gsap.set(target, vars);
    // A shape is the d attribute of the path inside the layer.
    const path = target.querySelector("path");
    if (d !== undefined && path) gsap.set(path, { attr: { d } });
  }
}

/**
 * Build one planned timeline, paused at time 0. Starting values are applied with gsap.set outside
 * the timeline (applyGsapSets): a zero-length set at time 0 inside a timeline is undone when the
 * playhead returns to exactly 0, which would break "hold the first value".
 */
export function buildGsapTimeline(
  plan: GsapPlan,
  timelinePlan: GsapTimelinePlan,
  resolveTarget: (elementId: string) => Element | null,
  vars: TimelineVars = {},
): Timeline {
  const eases = createEases(plan);
  const timeline = gsap.timeline({ paused: true, ...vars });
  for (const tween of timelinePlan.tweens) {
    const ids = tween.stagger?.children ?? [tween.target];
    // A shape is the d attribute of the path inside the layer.
    const shape = tween.property === "d";
    const resolved = ids.map((id, index) => {
      const node = resolveTarget(id);
      return { node: shape ? (node?.querySelector("path") ?? null) : node, index };
    });
    const found = resolved.filter(
      (entry): entry is { node: Element; index: number } => !!entry.node,
    );
    if (found.length === 0) continue;
    const targets = found.map((entry) => entry.node);
    // A layer following a path: its evenly spaced samples, straight from one to the next.
    if (tween.keyframes) {
      timeline.to(
        targets,
        {
          keyframes: { ...tween.keyframes, easeEach: "none" },
          duration: tween.duration,
          ease: "none",
        },
        tween.position,
      );
      continue;
    }
    // Each child keeps its own delay, even when another child isn't on the page.
    const delays = tween.stagger && found.map((entry) => tween.stagger!.delays[entry.index] ?? 0);
    timeline.fromTo(
      targets,
      shape ? { attr: { d: tween.from } } : { [tween.property]: tween.from },
      {
        ...(shape ? { attr: { d: tween.to } } : { [tween.property]: tween.to }),
        duration: tween.duration,
        ease: eases.get(tween.ease) ?? "none",
        immediateRender: false,
        ...(delays && { stagger: (index: number) => delays[index] ?? 0 }),
      },
      tween.position,
    );
  }
  for (const label of timelinePlan.labels) timeline.addLabel(label.name, label.at);
  return timeline;
}

/**
 * The GSAP adapter's player: the shared plan built as a real GSAP timeline on real DOM nodes,
 * behind the same AnimationPlayer contract as the reference player.
 */
export function createGsapPlayer(options: GsapPlayerOptions): AnimationPlayer {
  const plan = planGsapTimeline(options.project);
  const active =
    plan.interactions.find((interaction) => interaction.id === options.timelineId) ?? plan.load;
  const listeners = new Set<(player: AnimationPlayer) => void>();
  let loop = options.loop ?? false;
  let playing = false;
  let destroyed = false;
  const notify = () => listeners.forEach((listener) => listener(player));

  // A context records every set and tween so destroy() can hand the DOM back untouched.
  let timeline!: Timeline;
  const context = gsap.context(() => {
    applyGsapSets(plan, options.resolveTarget);
    // Editing an interaction happens after the page has loaded: show the load animation finished.
    if (active !== plan.load) buildGsapTimeline(plan, plan.load, options.resolveTarget).progress(1);
    timeline = buildGsapTimeline(plan, active, options.resolveTarget, {
      repeat: loop ? -1 : 0,
      onUpdate: notify,
      onComplete: () => {
        playing = false;
        notify();
      },
    });
  });
  timeline.timeScale(options.speed ?? 1);
  const durationMs = active.duration * 1000;
  const atEnd = () => !loop && timeline.time() >= active.duration;

  const player: AnimationPlayer = {
    get time() {
      return Math.min(durationMs, timeline.time() * 1000);
    },
    get duration() {
      return durationMs;
    },
    get playing() {
      return playing;
    },
    get speed() {
      return timeline.timeScale();
    },
    get loop() {
      return loop;
    },
    play() {
      if (destroyed || durationMs === 0) return;
      if (atEnd()) timeline.restart();
      else timeline.play();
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
      timeline.resume();
      playing = true;
      notify();
    },
    restart() {
      if (destroyed || durationMs === 0) return;
      timeline.restart();
      playing = true;
      notify();
    },
    seek(ms) {
      const clamped = Math.min(durationMs, Math.max(0, ms));
      timeline.seek(clamped / 1000, true);
      notify();
    },
    setSpeed(speed) {
      if (!Number.isFinite(speed) || speed <= 0) {
        throw new RangeError("Playback speed must be greater than 0.");
      }
      timeline.timeScale(speed);
      notify();
    },
    setLoop(next) {
      const time = timeline.time();
      loop = next;
      timeline.repeat(next ? -1 : 0);
      timeline.time(time, true);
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
      // Revert removes every inline style GSAP wrote, handing the DOM back to its owner.
      context.revert();
    },
  };
  return player;
}
