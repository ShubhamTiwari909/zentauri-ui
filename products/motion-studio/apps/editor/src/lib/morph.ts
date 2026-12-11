/**
 * Morphing (Phase 7 extras): any two shapes can morph once they share a template. Every shape
 * key is resampled to the same number of points along its length, as straight segments, and a
 * closed shape starts at the point nearest the previous shape's start, so the morph doesn't
 * twist. The browser measures the paths, so this runs in the editor; exports just get strings.
 */

export const MORPH_POINTS = 48;

type Point = [number, number];
type ViewBox = readonly [number, number, number, number];

const SVG = "http://www.w3.org/2000/svg";

export const isClosed = (d: string) => /[Zz]\s*$/.test(d.trim());

/** `count` points spread evenly along the path's length. */
export function samplePoints(d: string, count: number, closed: boolean): Point[] {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("style", "position:absolute;width:0;height:0;visibility:hidden");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", d);
  svg.append(path);
  document.body.append(svg);
  try {
    const length = path.getTotalLength();
    return Array.from({ length: count }, (_, i) => {
      const at = closed ? (i / count) * length : (i / (count - 1)) * length;
      const point = path.getPointAtLength(at);
      return [point.x, point.y] as Point;
    });
  } finally {
    svg.remove();
  }
}

/** Fit points from one viewBox into another, keeping their proportions, centred. */
export function fitViewBox(points: Point[], from: ViewBox, to: ViewBox): Point[] {
  const scale = Math.min(to[2] / from[2], to[3] / from[3]);
  const dx = to[0] + (to[2] - from[2] * scale) / 2;
  const dy = to[1] + (to[3] - from[3] * scale) / 2;
  return points.map(([x, y]) => [dx + (x - from[0]) * scale, dy + (y - from[1]) * scale]);
}

/** A closed shape's points, rotated to start nearest the reference's first point. */
export function alignStart(points: Point[], reference: Point[]): Point[] {
  const [rx, ry] = reference[0]!;
  let best = 0;
  let bestDistance = Infinity;
  points.forEach(([x, y], i) => {
    const distance = (x - rx) ** 2 + (y - ry) ** 2;
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return [...points.slice(best), ...points.slice(0, best)];
}

const round = (value: number) => String(Number(value.toFixed(2)));

export const toPath = (points: Point[], closed: boolean) =>
  `M ${points.map(([x, y]) => `${round(x)} ${round(y)}`).join(" L ")}${closed ? " Z" : ""}`;

/**
 * The shape keys for a morph: the existing outlines, resampled, and the new shape, resampled,
 * fitted into the layer's viewBox and aligned to start where the first outline starts. They
 * share one template, so engines can morph between them number by number.
 */
export function morphShapes(
  existing: string[],
  viewBox: ViewBox,
  target: { d: string; viewBox: ViewBox },
): { existing: string[]; target: string } {
  const closed = existing.every(isClosed) && isClosed(target.d);
  const resampled = existing.map((d) => samplePoints(d, MORPH_POINTS, closed));
  let next = fitViewBox(samplePoints(target.d, MORPH_POINTS, closed), target.viewBox, viewBox);
  if (closed && resampled[0]) next = alignStart(next, resampled[0]);
  return {
    existing: resampled.map((points) => toPath(points, closed)),
    target: toPath(next, closed),
  };
}
