import { it, expect } from "vitest";
import { chain, corners, perspective, move, localPoint, rotate, scale } from "./matrix";
it("projects a centered product card with perspective 800", () => {
  for (const z of [0, 200]) {
    const matrix = chain(move(100, 50), perspective(800), move(-100, -50, z));
    const points = corners(matrix, 200, 100);
    expect(points[2]!.x - points[0]!.x).toBeCloseTo((200 * 800) / (800 - z), 8);
    expect(points[2]!.y - points[0]!.y).toBeCloseTo((100 * 800) / (800 - z), 8);
    expect(localPoint(matrix, points[2]!.x, points[2]!.y).x).toBeCloseTo(200);
  }
});
it("rejects invalid projection, unsafe planes and singular hits", () => {
  expect(() => perspective(0)).toThrow();
  expect(() => corners(chain(perspective(800), move(0, 0, 770)), 1, 1)).toThrow();
  for (const m of [scale(0), rotate("y", 90)])
    expect(() => localPoint(m, 0, 0)).toThrow(/Singular/);
});
