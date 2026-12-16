// Row-major matrices acting on homogeneous column vectors, in CSS pixels.
export type DepthMatrix = number[];
export type Point3 = [number, number, number];
export const identity = (): DepthMatrix => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function multiply(a: DepthMatrix, b: DepthMatrix) {
  return a.map((_, i) =>
    [0, 1, 2, 3].reduce((n, k) => n + a[(i & 12) + k]! * b[4 * k + (i % 4)]!, 0),
  );
}
export const chain = (...ms: DepthMatrix[]) => ms.reduce(multiply, identity());
export const move = (x: number, y: number, z = 0) => [
  1,
  0,
  0,
  x,
  0,
  1,
  0,
  y,
  0,
  0,
  1,
  z,
  0,
  0,
  0,
  1,
];
export const scale = (s: number) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function rotate(axis: "x" | "y" | "z", degrees: number) {
  const a = (degrees * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  if (axis === "x") return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1];
  if (axis === "y") return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1];
  return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}
export function perspective(p: number) {
  if (!Number.isFinite(p) || p <= 0) throw Error("Perspective must be positive.");
  const m = identity();
  m[14] = -1 / p;
  return m;
}
export function projectPoint(m: DepthMatrix, [x, y, z]: Point3) {
  const row = (i: number) => m[i]! * x + m[i + 1]! * y + m[i + 2]! * z + m[i + 3]!;
  const w = row(12);
  if (!(w >= 0.05))
    throw Error("The layer crosses the safe camera plane. Lower Z or increase perspective.");
  const point = { x: row(0) / w, y: row(4) / w, z: row(8) / w, w };
  if (!Object.values(point).every(Number.isFinite)) throw Error("Non-finite projection.");
  return point;
}
export function corners(m: DepthMatrix, width: number, height: number) {
  return (
    [
      [0, 0, 0],
      [width, 0, 0],
      [width, height, 0],
      [0, height, 0],
    ] as Point3[]
  ).map((p) => projectPoint(m, p));
}
/** Invert the planar homography at local z=0. An edge-on face has no hit area. */
export function localPoint(m: DepthMatrix, x: number, y: number) {
  const a = m[0]! - x * m[12]!,
    b = m[1]! - x * m[13]!,
    c = x * m[15]! - m[3]!;
  const d = m[4]! - y * m[12]!,
    e = m[5]! - y * m[13]!,
    f = y * m[15]! - m[7]!;
  const det = a * e - b * d;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-9)
    throw Error("Singular projection. Choose a visible face.");
  return { x: (c * e - b * f) / det, y: (a * f - c * d) / det };
}
