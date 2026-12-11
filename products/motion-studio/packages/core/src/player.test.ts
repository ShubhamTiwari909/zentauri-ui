import { describe, expect, it, vi } from "vitest";
import { createReferencePlayer, type Ticker } from "./player";

/** A frame clock the test advances by hand. */
function manualTicker() {
  let now = 0;
  let nextHandle = 1;
  const pending = new Map<number, (now: number) => void>();
  const ticker: Ticker = {
    now: () => now,
    request: (callback) => {
      const handle = nextHandle++;
      pending.set(handle, callback);
      return handle;
    },
    cancel: (handle) => void pending.delete(handle),
  };
  /** Advance the clock in frames of `step` ms, running each frame's callbacks. */
  const advance = (ms: number, step = 16) => {
    let left = ms;
    while (left > 0) {
      const dt = Math.min(step, left);
      now += dt;
      left -= dt;
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(now));
    }
  };
  return { ticker, advance, pendingCount: () => pending.size };
}

describe("createReferencePlayer", () => {
  it("starts paused at 0", () => {
    const { ticker } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    expect(player.time).toBe(0);
    expect(player.playing).toBe(false);
  });

  it("advances in real time while playing", () => {
    const { ticker, advance } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    player.play();
    advance(400);
    expect(player.time).toBeCloseTo(400, 6);
  });

  it("stops at the end when not looping, and play restarts from 0", () => {
    const { ticker, advance, pendingCount } = manualTicker();
    const player = createReferencePlayer({ duration: 500, ticker });
    player.play();
    advance(800);
    expect(player.time).toBe(500);
    expect(player.playing).toBe(false);
    expect(pendingCount()).toBe(0);
    player.play();
    expect(player.time).toBe(0);
    expect(player.playing).toBe(true);
  });

  it("wraps around when looping", () => {
    const { ticker, advance } = manualTicker();
    const player = createReferencePlayer({ duration: 500, ticker, loop: true });
    player.play();
    advance(1200, 10);
    expect(player.playing).toBe(true);
    expect(player.time).toBeCloseTo(200, 6);
  });

  it("pauses and resumes without losing time", () => {
    const { ticker, advance } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    player.play();
    advance(300);
    player.pause();
    advance(500);
    expect(player.time).toBeCloseTo(300, 6);
    player.resume();
    advance(200);
    expect(player.time).toBeCloseTo(500, 6);
  });

  it("seeks within bounds and keeps playing from the new time", () => {
    const { ticker, advance } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    player.seek(-50);
    expect(player.time).toBe(0);
    player.seek(5000);
    expect(player.time).toBe(1000);
    player.seek(600);
    player.play();
    advance(100);
    expect(player.time).toBeCloseTo(700, 6);
  });

  it("scales time by speed", () => {
    const { ticker, advance } = manualTicker();
    const player = createReferencePlayer({ duration: 2000, ticker });
    player.setSpeed(0.5);
    player.play();
    advance(400);
    expect(player.time).toBeCloseTo(200, 6);
    player.setSpeed(2);
    advance(400);
    expect(player.time).toBeCloseTo(1000, 6);
  });

  it("rejects non-positive speeds", () => {
    const { ticker } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    expect(() => player.setSpeed(0)).toThrow(RangeError);
    expect(() => player.setSpeed(Number.NaN)).toThrow(RangeError);
  });

  it("restart seeks to 0 and plays", () => {
    const { ticker, advance } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    player.seek(800);
    player.restart();
    advance(100);
    expect(player.time).toBeCloseTo(100, 6);
  });

  it("notifies subscribers and stops after unsubscribe or destroy", () => {
    const { ticker, advance, pendingCount } = manualTicker();
    const player = createReferencePlayer({ duration: 1000, ticker });
    const listener = vi.fn();
    const unsubscribe = player.subscribe(listener);
    player.play();
    advance(48);
    const calls = listener.mock.calls.length;
    expect(calls).toBeGreaterThan(1);
    unsubscribe();
    advance(48);
    expect(listener.mock.calls.length).toBe(calls);
    player.destroy();
    expect(player.playing).toBe(false);
    expect(pendingCount()).toBe(0);
    player.play();
    expect(player.playing).toBe(false);
  });

  it("does nothing for an empty timeline", () => {
    const { ticker } = manualTicker();
    const player = createReferencePlayer({ duration: 0, ticker });
    player.play();
    expect(player.playing).toBe(false);
  });
});
