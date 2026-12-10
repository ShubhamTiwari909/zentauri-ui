import type { AnimationPlayer, Project } from "@motion-studio/core";
import { planWaapi, WAAPI_VARIABLES, type WaapiTimelinePlan } from "./plan";

export type WaapiPlayerOptions = {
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

/** Register the animated CSS variables, once per document, so they interpolate. */
export function registerWaapiVariables(css: {
  registerProperty?: (definition: PropertyDefinition) => void;
}) {
  for (const variable of WAAPI_VARIABLES) {
    try {
      css.registerProperty?.({ ...variable, syntax: "<number>" });
    } catch {
      // Already registered: by an earlier player, or by the page.
    }
  }
}

/**
 * One planned timeline's animations on DOM nodes, paused. Each is padded to the timeline's
 * duration (endDelay), so setting the same currentTime on all of them seeks the timeline.
 */
export function buildWaapiAnimations(
  timeline: WaapiTimelinePlan,
  resolveTarget: (elementId: string) => Element | null,
): Animation[] {
  const animations: Animation[] = [];
  for (const plan of timeline.animations) {
    const node = resolveTarget(plan.target);
    const target = plan.path ? node?.querySelector("path") : node;
    if (!target) continue;
    const animation = target.animate(
      plan.keyframes.map(({ offset, value, easing }) => ({
        offset,
        easing,
        [plan.property]: value,
      })),
      {
        duration: plan.duration,
        delay: plan.delay,
        endDelay: timeline.duration - plan.delay - plan.duration,
        fill: "both",
        composite: plan.composite,
      },
    );
    animation.pause();
    animations.push(animation);
  }
  return animations;
}

/**
 * The Web Animations adapter's player: the shared plan as the browser's own animations on real
 * DOM nodes, behind the same AnimationPlayer contract as the reference player. Every animation
 * stays paused and a frame loop sets their time, so seeking, speed and looping are exact. The
 * animations write no inline styles: cancelling them leaves the nodes as they were.
 */
export function createWaapiPlayer(options: WaapiPlayerOptions): AnimationPlayer {
  registerWaapiVariables(globalThis.CSS ?? {});
  const plan = planWaapi(options.project);
  const active =
    plan.interactions.find((interaction) => interaction.id === options.timelineId) ?? plan.load;
  const durationMs = active.duration;
  const listeners = new Set<(player: AnimationPlayer) => void>();
  let loop = options.loop ?? false;
  let speed = options.speed ?? 1;
  let playing = false;
  let destroyed = false;
  let time = 0;
  let frame = 0;
  let last = 0;
  const notify = () => listeners.forEach((listener) => listener(player));

  // Editing an interaction happens after the page has loaded: show the load animation finished.
  const rest: Animation[] = [];
  for (const timeline of [plan.load, ...plan.interactions]) {
    if (timeline === active) continue;
    const built = buildWaapiAnimations(timeline, options.resolveTarget);
    const at = timeline === plan.load ? timeline.duration : 0;
    built.forEach((animation) => (animation.currentTime = at));
    rest.push(...built);
  }
  const animations = buildWaapiAnimations(active, options.resolveTarget);
  const show = () => animations.forEach((animation) => (animation.currentTime = time));
  show();

  const tick = (now: number) => {
    time += (now - last) * speed;
    last = now;
    if (time >= durationMs) {
      if (loop && durationMs > 0) {
        time %= durationMs;
      } else {
        time = durationMs;
        playing = false;
      }
    }
    show();
    notify();
    if (playing) frame = requestAnimationFrame(tick);
  };
  const start = () => {
    playing = true;
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  };

  const player: AnimationPlayer = {
    get time() {
      return time;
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
      if (time >= durationMs) time = 0;
      start();
      notify();
    },
    pause() {
      if (!playing) return;
      playing = false;
      cancelAnimationFrame(frame);
      notify();
    },
    resume() {
      if (destroyed || playing || time >= durationMs) return;
      start();
      notify();
    },
    restart() {
      if (destroyed || durationMs === 0) return;
      time = 0;
      show();
      start();
      notify();
    },
    seek(ms) {
      time = Math.min(durationMs, Math.max(0, ms));
      show();
      notify();
    },
    setSpeed(next) {
      if (!Number.isFinite(next) || next <= 0) {
        throw new RangeError("Playback speed must be greater than 0.");
      }
      speed = next;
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
      cancelAnimationFrame(frame);
      listeners.clear();
      [...animations, ...rest].forEach((animation) => animation.cancel());
    },
  };
  return player;
}
