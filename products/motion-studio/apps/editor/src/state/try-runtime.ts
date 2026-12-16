import { isInteractive, timelineDuration, type Project } from "@motion-studio/core";
import { create } from "zustand";

/**
 * Try mode's clocks: the artboard as a live page, where every timeline keeps its own time, as
 * in an export. Load timelines play from the start; hover, click and in-view timelines play
 * forward or back when their trigger fires; scroll timelines follow the well's scroll. The
 * canvas samples the project at these times (sampleProject's `times`).
 */
export const useTryStore = create<{ times: Record<string, number> }>(() => ({ times: {} }));

type Clock = { time: number; direction: -1 | 0 | 1; duration: number };

let clocks = new Map<string, Clock>();
let handle: number | null = null;
let last = 0;
let preference: MediaQueryList | undefined;
let onPreference: (() => void) | undefined;

function publish() {
  useTryStore.setState({ times: Object.fromEntries([...clocks].map(([id, c]) => [id, c.time])) });
}

function tick(now: number) {
  const dt = last ? now - last : 0;
  last = now;
  let moving = false;
  for (const clock of clocks.values()) {
    if (clock.direction === 0) continue;
    clock.time = Math.min(clock.duration, Math.max(0, clock.time + dt * clock.direction));
    if (
      (clock.direction > 0 && clock.time >= clock.duration) ||
      (clock.direction < 0 && clock.time <= 0)
    ) {
      clock.direction = 0;
    } else {
      moving = true;
    }
  }
  publish();
  handle = moving ? requestAnimationFrame(tick) : null;
}

function run() {
  if (handle !== null) return;
  last = 0;
  handle = requestAnimationFrame(tick);
}

const clock = (id: string) => clocks.get(id);

export const tryRuntime = {
  /** Start trying a project (as engines play it): load timelines play, the rest rest at 0. */
  start(project: Project) {
    tryRuntime.stop();
    preference =
      typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
    const reduced = preference?.matches;
    onPreference = () => tryRuntime.start(project);
    preference?.addEventListener?.("change", onPreference);
    clocks = new Map(
      project.timelines.map((timeline) => [
        timeline.id,
        {
          time: reduced && !isInteractive(timeline) ? timelineDuration(timeline, project) : 0,
          direction: reduced || isInteractive(timeline) ? 0 : 1,
          duration: timelineDuration(timeline, project),
        } satisfies Clock,
      ]),
    );
    if (project.depth)
      clocks.set("$depth", {
        time: reduced ? project.depth.durationMs : 0,
        duration: project.depth.durationMs,
        direction: reduced ? 0 : 1,
      });
    publish();
    if (!reduced) run();
  },
  stop() {
    if (onPreference) preference?.removeEventListener?.("change", onPreference);
    preference = undefined;
    onPreference = undefined;
    if (handle !== null) cancelAnimationFrame(handle);
    handle = null;
    clocks = new Map();
    useTryStore.setState({ times: {} });
  },
  /** Replay the load timelines from the start; interactions keep where they are. */
  replayLoad(project: Project) {
    if (preference?.matches) return;
    const depth = clock("$depth");
    if (depth) {
      depth.time = 0;
      depth.direction = 1;
    }
    for (const timeline of project.timelines) {
      const c = clock(timeline.id);
      if (!c || isInteractive(timeline)) continue;
      c.time = 0;
      c.direction = 1;
    }
    run();
  },
  forward(id: string) {
    const c = clock(id);
    if (!c) return;
    if (preference?.matches) {
      c.time = c.duration;
      c.direction = 0;
      publish();
      return;
    }
    c.direction = 1;
    run();
  },
  back(id: string) {
    const c = clock(id);
    if (!c) return;
    if (preference?.matches) {
      c.time = 0;
      c.direction = 0;
      publish();
      return;
    }
    c.direction = -1;
    run();
  },
  /** Forward from rest or while reversing; back once forward or on its way there (as exported). */
  toggle(id: string) {
    const c = clock(id);
    if (!c) return;
    if (c.time === 0 || c.direction < 0) tryRuntime.forward(id);
    else tryRuntime.back(id);
  },
  replay(id: string) {
    const c = clock(id);
    if (!c) return;
    c.time = 0;
    tryRuntime.forward(id);
  },
  /** Set a scroll timeline's time directly: it follows the scroll, not a clock. */
  set(id: string, time: number) {
    const c = clock(id);
    if (preference?.matches) return;
    if (!c || c.time === time) return;
    c.time = Math.min(c.duration, Math.max(0, time));
    c.direction = 0;
    publish();
  },
  durationOf: (id: string) => clock(id)?.duration ?? 0,
};
