/**
 * The playback contract every engine adapter implements (plan, Module D). It exposes time and
 * transport only, never engine internals.
 */
export interface AnimationPlayer {
  /** Current time in ms, 0 to duration. */
  readonly time: number;
  readonly duration: number;
  readonly playing: boolean;
  readonly speed: number;
  readonly loop: boolean;
  /** Start playing. From the end of a non-looping run, starts again at 0. */
  play(): void;
  pause(): void;
  /** Continue from the current time without rewinding. */
  resume(): void;
  /** Seek to 0 and play. */
  restart(): void;
  /** Jump to a time in ms, clamped to 0–duration. Keeps the playing state. */
  seek(ms: number): void;
  /** Playback rate; 1 is real time. Must be greater than 0. */
  setSpeed(speed: number): void;
  setLoop(loop: boolean): void;
  /** Called after every time or state change. Returns an unsubscribe function. */
  subscribe(listener: (player: AnimationPlayer) => void): () => void;
  destroy(): void;
}

/** A frame clock. The default uses requestAnimationFrame; tests pass a manual one. */
export interface Ticker {
  now(): number;
  request(callback: (now: number) => void): number;
  cancel(handle: number): void;
}

// core has no DOM types: reach the host's clock through globalThis.
const host = globalThis as unknown as {
  performance?: { now(): number };
  requestAnimationFrame?: (callback: (now: number) => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
  setTimeout: (callback: () => void, ms: number) => number;
  clearTimeout: (handle: number) => void;
};

const hostNow = () => host.performance?.now() ?? Date.now();

/** requestAnimationFrame where it exists (browsers), a 60 Hz timeout elsewhere (Node, workers). */
export const animationFrameTicker: Ticker = {
  now: hostNow,
  request: (callback) =>
    host.requestAnimationFrame
      ? host.requestAnimationFrame(callback)
      : host.setTimeout(() => callback(hostNow()), 1000 / 60),
  cancel: (handle) =>
    host.cancelAnimationFrame ? host.cancelAnimationFrame(handle) : host.clearTimeout(handle),
};

export type ReferencePlayerOptions = {
  duration: number;
  loop?: boolean;
  speed?: number;
  ticker?: Ticker;
};

/**
 * The reference player: a headless clock over a project's duration. It owns time only; callers
 * sample the project at `player.time` (see sampleProject). Engines are checked against it.
 */
export function createReferencePlayer(options: ReferencePlayerOptions): AnimationPlayer {
  const ticker = options.ticker ?? animationFrameTicker;
  const duration = Math.max(0, options.duration);
  const listeners = new Set<(player: AnimationPlayer) => void>();
  let time = 0;
  let playing = false;
  let speed = validSpeed(options.speed ?? 1);
  let loop = options.loop ?? false;
  let handle: number | null = null;
  let lastNow = 0;
  let destroyed = false;

  const notify = () => listeners.forEach((listener) => listener(player));

  const stopTicking = () => {
    if (handle !== null) ticker.cancel(handle);
    handle = null;
  };

  const tick = (now: number) => {
    handle = null;
    if (!playing) return;
    const elapsed = Math.max(0, now - lastNow) * speed;
    lastNow = now;
    time += elapsed;

    if (time >= duration) {
      if (loop && duration > 0) {
        time %= duration;
      } else {
        time = duration;
        playing = false;
        notify();
        return;
      }
    }
    notify();
    handle = ticker.request(tick);
  };

  const startTicking = () => {
    if (destroyed || handle !== null) return;
    lastNow = ticker.now();
    handle = ticker.request(tick);
  };

  const player: AnimationPlayer = {
    get time() {
      return time;
    },
    get duration() {
      return duration;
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
      if (destroyed || duration === 0) return;
      if (time >= duration) time = 0;
      playing = true;
      startTicking();
      notify();
    },
    pause() {
      if (!playing) return;
      playing = false;
      stopTicking();
      notify();
    },
    resume() {
      if (destroyed || playing || time >= duration) return;
      playing = true;
      startTicking();
      notify();
    },
    restart() {
      time = 0;
      player.play();
    },
    seek(ms) {
      time = Math.min(duration, Math.max(0, ms));
      // Re-anchor the clock so the next tick doesn't add time from before the seek.
      lastNow = ticker.now();
      notify();
    },
    setSpeed(next) {
      speed = validSpeed(next);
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
      stopTicking();
      listeners.clear();
    },
  };
  return player;
}

function validSpeed(speed: number): number {
  if (!Number.isFinite(speed) || speed <= 0)
    throw new RangeError("Playback speed must be greater than 0.");
  return speed;
}
