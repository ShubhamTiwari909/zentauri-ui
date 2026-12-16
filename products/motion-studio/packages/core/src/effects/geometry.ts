/** Layers are clipped in their border box before ancestor transforms and canvas zoom. */
export function coverRadius(
  width: number,
  height: number,
  [x, y]: readonly [number, number] = [50, 50],
) {
  return Math.hypot((width * Math.max(x, 100 - x)) / 100, (height * Math.max(y, 100 - y)) / 100);
}
export function circleAt(radius: number, center: readonly [number, number] = [50, 50]) {
  return "circle(" + radius + "px at " + center[0] + "% " + center[1] + "%)";
}
