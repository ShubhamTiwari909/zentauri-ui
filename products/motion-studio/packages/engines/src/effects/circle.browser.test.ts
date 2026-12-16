import { expect, it } from "vitest";
import { coverRadius, circleAt } from "@motion-studio/core";
it("matches a standalone circle reveal in local coordinates at five seeks", async () => {
  const parent = document.createElement("div"),
    node = document.createElement("div");
  parent.style.cssText = "transform:rotate(12deg) scale(.5)";
  node.style.cssText = "width:400px;height:300px";
  parent.append(node);
  document.body.append(parent);
  const a = node.animate(
    [{ clipPath: "circle(0px at 50% 50%)" }, { clipPath: "circle(250px at 50% 50%)" }],
    { duration: 800, fill: "both" },
  );
  try {
    a.pause();
    await a.ready;
    for (const t of [0, 200, 400, 600, 800]) {
      a.currentTime = t;
      expect(getComputedStyle(node).clipPath).toBe(circleAt((coverRadius(400, 300) * t) / 800));
    }
    expect(coverRadius(400, 300, [0, 0])).toBe(500);
  } finally {
    a.cancel();
    parent.remove();
  }
});
