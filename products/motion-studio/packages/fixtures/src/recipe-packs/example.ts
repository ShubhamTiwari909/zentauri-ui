import { ProjectSchema, type Recipe } from "@motion-studio/core";

export function example(recipe: Recipe) {
  const slot = recipe.slots[0];
  const type = slot.kinds.includes("rect") ? "rect" : slot.kinds[0]!;
  const count = slot.count === "one" ? 1 : 3;
  const ids = Array.from({ length: count }, (_, i) => "item-" + (i + 1));
  const project = ProjectSchema.parse({
    schemaVersion: 11,
    project: { name: recipe.name, width: 600, height: 300 },
    timelines: [],
    elements: ids.map((id, i) => ({
      id,
      name: id,
      type,
      frame: {
        x: count === 1 ? 200 : 50 + 180 * i,
        y: 80,
        width: count === 1 && type !== "path" ? 200 : 140,
        height: 140,
      },
      ...(type === "path"
        ? {
            viewBox: [0, 0, 140, 140],
            d: "M14 70 L56 112 L126 28",
            style: { stroke: "#3864ef", strokeWidth: 9, strokeLinecap: "butt" },
          }
        : type === "text"
          ? { content: "Build\nbetter\nmotion", style: { fontSize: 32, color: "#3864ef" } }
          : { style: { backgroundColor: ["#3864ef", "#18917f", "#ee6849"][i], borderRadius: 22 } }),
    })),
  });
  return { project, bindings: { [slot.name]: ids } };
}
