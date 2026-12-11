/** Display frame rate for the ruler. The schema stores milliseconds; frames are a view. */
export const DISPLAY_FPS = 24;
/** A heavier "footage" rule every half second, as on an exposure sheet. */
export const FOOTAGE_EVERY_FRAMES = 12;

export const msToFrame = (ms: number) => Math.round((ms / 1000) * DISPLAY_FPS);
export const frameToMs = (frame: number) => (frame / DISPLAY_FPS) * 1000;

export const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

/** Visible timeline span: the duration, rounded up to the next half second, plus one footage step of air. */
export function timelineSpanMs(durationMs: number) {
  const step = (FOOTAGE_EVERY_FRAMES / DISPLAY_FPS) * 1000;
  return Math.max(step * 2, Math.ceil(durationMs / step) * step + step);
}
