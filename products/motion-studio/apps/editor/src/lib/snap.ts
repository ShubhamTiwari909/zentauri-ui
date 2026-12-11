/**
 * Snapping for timeline drags: a time within `thresholdMs` of a target lands on it. The closest
 * target wins. Returns the snapped time and the target it snapped to, if any.
 */
export function snapTime(
  candidateMs: number,
  targets: readonly number[],
  thresholdMs: number,
): { t: number; snappedTo: number | null } {
  let best: number | null = null;
  for (const target of targets) {
    const distance = Math.abs(target - candidateMs);
    if (distance <= thresholdMs && (best === null || distance < Math.abs(best - candidateMs))) {
      best = target;
    }
  }
  return best === null ? { t: candidateMs, snappedTo: null } : { t: best, snappedTo: best };
}

/**
 * What a drag snaps to: the playhead, markers, footage lines (every half second) and keys that
 * aren't being dragged.
 */
export function snapTargets(options: {
  playheadMs: number;
  markerTimes: readonly number[];
  keyTimes: readonly number[];
  footageMs: number;
  spanMs: number;
}): number[] {
  const footage: number[] = [];
  for (let t = 0; t <= options.spanMs; t += options.footageMs) footage.push(Math.round(t));
  return [
    ...new Set([options.playheadMs, ...options.markerTimes, ...options.keyTimes, ...footage]),
  ];
}
